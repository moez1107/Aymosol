import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { formatAttributionBlock, sanitizeAttribution } from "@/lib/drip-attribution";
import { calculateLeadScore } from "@/lib/growth-ops-helpers";
import { triggerInboundLeadNotification } from "@/lib/integrations.server";
import { loadRestaurantLandingConfig } from "@/lib/landing-page.server";
import { sendPushToRole } from "@/lib/web-push.server";
import {
  getSupabaseServerConfigIssue,
  isSupabaseServerReady,
} from "@/integrations/supabase/server-env";

const RestaurantLeadSchema = z.object({
  ownerName: z.string().trim().min(2, "Please enter your name.").max(120),
  restaurantName: z.string().trim().min(2, "Please enter your restaurant name.").max(140),
  phone: z.string().trim().min(7, "Please enter a valid WhatsApp / phone number.").max(40),
  email: z.string().trim().email("Please enter a valid email address.").max(180).optional().or(z.literal("")),
  city: z.string().trim().min(2, "Please enter your city.").max(80),
  branches: z.string().trim().max(40).optional().default("1"),
  monthlyOrders: z.string().trim().max(60).optional().default(""),
  notes: z.string().trim().max(1000).optional().default(""),
  attribution: z.record(z.string(), z.unknown()).optional(),
});

export const Route = createFileRoute("/api/landing-page")({
  server: {
    handlers: {
      GET: async () => {
        const config = await loadRestaurantLandingConfig();
        return Response.json(
          { ok: true, config },
          { headers: { "cache-control": "no-store" } },
        );
      },

      POST: async ({ request }) => {
        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
        }

        const parsed = RestaurantLeadSchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: parsed.error.issues[0]?.message || "Please fill in the required fields." },
            { status: 400 },
          );
        }

        const d = parsed.data;
        const cleanAttr = sanitizeAttribution(d.attribution);
        const attrBlock = cleanAttr ? formatAttributionBlock(cleanAttr) : "";
        const safeEmail = d.email?.trim().toLowerCase() || "";

        const budgetHint =
          d.branches.includes("4") || d.branches.includes("5")
            ? "PKR 250,000+"
            : d.branches.includes("2") || d.branches.includes("3")
              ? "PKR 150,000"
              : "PKR 75,000";

        const scoreRes = calculateLeadScore({
          email: safeEmail || null,
          phone: d.phone,
          company: d.restaurantName,
          source: "booking_restaurant_landing",
          budgetText: budgetHint,
          ...(cleanAttr ? { attribution: cleanAttr } : {}),
          notes: d.notes,
        });

        const noteLines = [
          "[RESTAURANT_5IN1_AD_LANDING]",
          `[LEAD_SCORE] ${scoreRes.score}/100 (${scoreRes.temperature.toUpperCase()})`,
          `Restaurant: ${d.restaurantName}`,
          `City: ${d.city}`,
          `Branches: ${d.branches || "1"}`,
          d.monthlyOrders ? `Est. Monthly Orders: ${d.monthlyOrders}` : "",
          d.notes ? `Owner Note: ${d.notes}` : "",
          attrBlock || "",
        ]
          .filter(Boolean)
          .join("\n");

        if (isSupabaseServerReady() && !getSupabaseServerConfigIssue()) {
          try {
            const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
            await supabaseAdmin.from("leads").insert({
              name: d.ownerName,
              email: safeEmail || null,
              phone: d.phone,
              company: d.restaurantName,
              service: "5-in-1 Restaurant OS (Demo)",
              source: "restaurant_ad_landing",
              stage: "new",
              priority:
                scoreRes.temperature === "hot"
                  ? "high"
                  : scoreRes.temperature === "warm"
                    ? "medium"
                    : "low",
              value_usd: 0,
              notes: noteLines,
            });
            await supabaseAdmin.from("contact_messages").insert({
              name: d.ownerName,
              email: safeEmail || `${d.phone.replace(/\D/g, "")}@whatsapp.lead`,
              phone: d.phone,
              subject: `Restaurant 5-in-1 Demo: ${d.restaurantName} (${d.city})`,
              message: noteLines,
            });
          } catch {
            // Non-blocking DB mirror
          }
        }

        await Promise.allSettled([
          triggerInboundLeadNotification({
            source: "contact",
            name: d.ownerName,
            email: safeEmail || "aymo.digital2801@gmail.com",
            phone: d.phone,
            company: d.restaurantName,
            service: "5-in-1 Restaurant OS (Ad Landing Demo)",
            budget: `${d.branches || "1"} branch(es) · ${d.monthlyOrders || "orders TBD"}`,
            details: noteLines,
            ...(cleanAttr ? { attribution: cleanAttr } : {}),
          }),
          sendPushToRole({
            roles: ["admin"],
            kind: "new_lead",
            title: `Restaurant Demo: ${d.restaurantName}`,
            body: `${d.ownerName} · ${d.city} · ${d.branches || "1"} branch (${scoreRes.temperature.toUpperCase()})`,
            url: "/admin/crm",
            tag: `restro-lead-${Date.now()}`,
          }),
        ]);

        return Response.json(
          {
            ok: true,
            score: scoreRes.score,
            temperature: scoreRes.temperature,
          },
          { status: 201, headers: { "cache-control": "no-store" } },
        );
      },
    },
  },
});
