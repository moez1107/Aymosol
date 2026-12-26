import crypto from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  buildBookingIcs,
  calculateLeadScore,
  extractBudgetUsdEstimate,
  formatReferralMarker,
  formatSlotLabel,
  generateMeetingUrl,
  getAvailableSlotsForDate,
  getBookableDates,
  normalizeReferralCode,
} from "@/lib/growth-ops-helpers";
import { formatAttributionBlock, sanitizeAttribution } from "@/lib/drip-attribution";
import {
  sendUnifiedEmail,
  triggerInboundLeadNotification,
} from "@/lib/integrations.server";
import {
  getSupabaseServerConfigIssue,
  isSupabaseServerReady,
} from "@/integrations/supabase/server-env";

const BookSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a valid date."),
  time: z.string().regex(/^\d{2}:\d{2}$/, "Pick a valid time slot."),
  meetingType: z.enum(["video", "whatsapp", "phone"]).default("video"),
  name: z.string().trim().min(2, "Enter your full name.").max(120),
  email: z.string().trim().email("Enter a valid email address.").max(180),
  phone: z.string().trim().max(40).optional(),
  company: z.string().trim().max(140).optional(),
  service: z.string().trim().max(140).optional(),
  budget: z.string().trim().max(100).optional(),
  notes: z.string().trim().max(1000).optional(),
  refCode: z.string().trim().max(32).optional(),
  attribution: z
    .object({
      utm_source: z.string().trim().max(80).optional(),
      utm_medium: z.string().trim().max(80).optional(),
      utm_campaign: z.string().trim().max(120).optional(),
      utm_term: z.string().trim().max(100).optional(),
      utm_content: z.string().trim().max(100).optional(),
      fbclid: z.string().trim().max(160).optional(),
      gclid: z.string().trim().max(160).optional(),
      landing_page: z.string().trim().max(180).optional(),
      referrer: z.string().trim().max(180).optional(),
      captured_at: z.string().trim().max(40).optional(),
    })
    .optional(),
});

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getAdminDb(): Promise<any | null> {
  if (!isSupabaseServerReady() || getSupabaseServerConfigIssue()) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
  return supabaseAdmin;
}

export const Route = createFileRoute("/api/bookings/schedule")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const dates = getBookableDates(14);
        const reqDate = url.searchParams.get("date");
        const selectedDate =
          reqDate && /^\d{4}-\d{2}-\d{2}$/.test(reqDate) ? reqDate : dates[0] || new Date().toISOString().slice(0, 10);

        const bookedSlots: string[] = [];
        const db = await getAdminDb();
        if (db) {
          const { data } = await db
            .from("bookings")
            .select("preferred_time, status")
            .eq("preferred_date", selectedDate)
            .neq("status", "cancelled")
            .limit(100);
          if (Array.isArray(data)) {
            for (const row of data) {
              if (row.preferred_time) {
                bookedSlots.push(String(row.preferred_time).slice(0, 5));
              }
            }
          }
        }

        const slots = getAvailableSlotsForDate(selectedDate, bookedSlots);
        return Response.json(
          {
            ok: true,
            timezone: "PKT (UTC+5)",
            dates,
            selectedDate,
            slots,
          },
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

        const parsed = BookSchema.safeParse(raw);
        if (!parsed.success) {
          const msg = parsed.error.issues[0]?.message || "Please check your booking details.";
          return Response.json({ ok: false, error: msg }, { status: 400 });
        }

        const d = parsed.data;
        const db = await getAdminDb();

        // Check real double-booking collision
        if (db) {
          const { data: conflict } = await db
            .from("bookings")
            .select("id")
            .eq("preferred_date", d.date)
            .eq("preferred_time", d.time)
            .neq("status", "cancelled")
            .limit(1)
            .maybeSingle();
          if (conflict) {
            return Response.json(
              { ok: false, error: "That slot was just booked. Please pick another time." },
              { status: 409 },
            );
          }
        }

        const bookingSeed = crypto.randomBytes(6).toString("hex");
        const meetingUrl = generateMeetingUrl(bookingSeed, d.meetingType);
        const cleanAttr = sanitizeAttribution(d.attribution);
        const cleanRef = normalizeReferralCode(d.refCode);
        const estBudgetUsd = extractBudgetUsdEstimate(d.budget);
        const score = calculateLeadScore({
          email: d.email,
          phone: d.phone ?? null,
          company: d.company ?? null,
          source: "booking",
          budgetText: d.budget ?? null,
          valueUsd: estBudgetUsd,
          attribution: cleanAttr ?? null,
          hasReferral: Boolean(cleanRef),
        });

        const attrBlock = formatAttributionBlock(cleanAttr);
        const composedNotes = [
          d.notes?.trim() || "",
          meetingUrl ? `Meeting Link: ${meetingUrl}` : "",
          d.budget ? `Budget: ${d.budget}` : "",
          `[LEAD_SCORE] ${score.score}/100 (${score.temperature.toUpperCase()})`,
          cleanRef ? formatReferralMarker(cleanRef) : "",
          attrBlock || "",
        ]
          .filter(Boolean)
          .join("\n\n");

        let bookingId = bookingSeed;
        if (db) {
          const { data: inserted, error: bErr } = await db
            .from("bookings")
            .insert({
              name: d.name,
              email: d.email.toLowerCase(),
              phone: d.phone || null,
              company: d.company || null,
              service: d.service || "Discovery Call",
              preferred_date: d.date,
              preferred_time: d.time,
              meeting_type: d.meetingType,
              status: "confirmed",
              is_read: false,
              notes: composedNotes,
            })
            .select("id")
            .single();
          if (bErr) {
            return Response.json({ ok: false, error: "Could not confirm booking." }, { status: 500 });
          }
          if (inserted?.id) bookingId = String(inserted.id);

          // Mirror into leads pipeline with auto-score priority
          await db
            .from("leads")
            .insert({
              name: d.name,
              email: d.email.toLowerCase(),
              phone: d.phone || null,
              company: d.company || null,
              service: d.service || "Discovery Call",
              source: "booking",
              stage: "qualified",
              priority: score.temperature === "hot" ? "high" : "medium",
              value_usd: estBudgetUsd,
              next_follow_up: d.date,
              notes: composedNotes,
            })
            .catch(() => {});
        }

        const timeLabel = formatSlotLabel(d.time);
        const icsContent = buildBookingIcs({
          id: bookingId,
          date: d.date,
          time: d.time,
          title: `Aymo Digital Discovery Call — ${d.service || "Strategy"}`,
          description: meetingUrl
            ? `Join video call: ${meetingUrl}\n${d.notes || ""}`
            : `Meeting type: ${d.meetingType}\nPhone: ${d.phone || "N/A"}`,
          location: meetingUrl || d.meetingType.toUpperCase(),
        });

        // Send confirmation email to visitor with meeting link
        const safeName = escapeHtml(d.name);
        const safeDate = escapeHtml(d.date);
        const safeTime = escapeHtml(`${timeLabel} PKT`);
        const safeLink = meetingUrl ? escapeHtml(meetingUrl) : "";
        void sendUnifiedEmail({
          to: d.email.toLowerCase(),
          subject: `Confirmed: Discovery Call on ${d.date} at ${timeLabel} PKT — Aymo Digital`,
          text: `Hi ${d.name},\n\nYour 30-minute discovery call is confirmed!\nDate: ${d.date}\nTime: ${timeLabel} PKT (UTC+5)\nFormat: ${d.meetingType}${meetingUrl ? `\nJoin Video Link: ${meetingUrl}` : ""}\n\n— Aymo Digital`,
          html: `<div style="font-family:Inter,system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:28px 24px;background:#faf8f5;color:#261a14;border-radius:16px;border:1px solid #e5e0d8;"><p style="margin:0 0 6px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#059669;">Call Confirmed</p><h2 style="margin:0 0 12px;">See you on ${safeDate}, ${safeName}</h2><p style="margin:0 0 16px;font-size:14px;color:#5c4d44;"><strong>Date:</strong> ${safeDate}<br/><strong>Time:</strong> ${safeTime}<br/><strong>Type:</strong> ${escapeHtml(d.meetingType)}</p>${safeLink ? `<div style="margin:20px 0;"><a href="${safeLink}" style="display:inline-block;background:#261a14;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;border-radius:10px;">Join HD Video Room</a></div><p style="font-size:11px;color:#6b7280;font-family:monospace;">${safeLink}</p>` : ""}</div>`,
          eventType: "booking_confirmed_client",
        }).catch(() => {});

        void triggerInboundLeadNotification({
          source: "booking",
          name: d.name,
          email: d.email.toLowerCase(),
          ...(d.phone ? { phone: d.phone } : {}),
          ...(d.company ? { company: d.company } : {}),
          service: `${d.service || "Discovery Call"} (${score.temperature.toUpperCase()} ${score.score}/100)`,
          ...(d.budget ? { budget: d.budget } : {}),
          timeline: `${d.date} at ${timeLabel} PKT`,
          details: composedNotes,
          ...(cleanAttr ? { attribution: cleanAttr } : {}),
        }).catch(() => {});

        return Response.json({
          ok: true,
          booking: {
            id: bookingId,
            date: d.date,
            time: d.time,
            timeLabel,
            timezone: "PKT (UTC+5)",
            meetingType: d.meetingType,
            meetingUrl,
            icsContent,
          },
          leadScore: score,
        });
      },
    },
  },
});
