import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  captureExitIntentLead,
  getPublicActivityBundle,
  getPublicRewardsSummary,
  lookupReferralCode,
} from "@/lib/rewards.server";

const ExitIntentSchema = z.object({
  action: z.literal("exit_intent_claim"),
  email: z.string().email().max(160),
  name: z.string().max(100).optional(),
  sourcePath: z.string().max(140).optional(),
  website: z.string().max(80).optional(), // honeypot
});

export const Route = createFileRoute("/api/rewards/public")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const url = new URL(request.url);
        const refParam = url.searchParams.get("ref")?.trim();
        const includeActivity = url.searchParams.get("include") === "activity";

        const config = await getPublicRewardsSummary();

        if (includeActivity) {
          const activity = await getPublicActivityBundle();
          return Response.json(
            { ok: true, config, ...activity },
            { headers: { "cache-control": "no-store" } },
          );
        }

        if (refParam) {
          const info = await lookupReferralCode(refParam);
          return Response.json(
            {
              ok: true,
              config,
              referral: info.valid
                ? {
                    valid: true,
                    code: info.code,
                    referrerFirstName: info.referrerFirstName || "Partner",
                    discountPct: info.discountPct,
                    rewardPct: info.rewardPct,
                  }
                : { valid: false, discountPct: 0, rewardPct: 0 },
            },
            { headers: { "cache-control": "no-store" } },
          );
        }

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

        const parsed = ExitIntentSchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: "Please enter a valid email address." },
            { status: 400 },
          );
        }

        // Silent honeypot drop for bots
        if (parsed.data.website && parsed.data.website.trim().length > 0) {
          return Response.json({ ok: true, message: "Thank you!" });
        }

        const ip =
          request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
          request.headers.get("x-real-ip")?.trim() ||
          "unknown";

        const res = await captureExitIntentLead({
          email: parsed.data.email,
          ...(parsed.data.name ? { name: parsed.data.name } : {}),
          ...(parsed.data.sourcePath ? { sourcePath: parsed.data.sourcePath } : {}),
          clientIp: ip,
        });
        return Response.json(res, {
          status: res.ok ? 200 : 400,
          headers: { "cache-control": "no-store" },
        });
      },
    },
  },
});
