import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authorizePushBearer } from "@/lib/web-push.server";
import {
  claimDailyStreak,
  claimMemberMilestone,
  executeMemberGiftBox,
  executeMemberScratch,
  executeMemberSpin,
  getMemberRewardsDashboard,
  recordServiceOrderWithDiscount,
  registerOrAttachMemberReferral,
} from "@/lib/rewards.server";

const MemberActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("register_referral"),
    name: z.string().max(120).optional(),
    referralCode: z.string().max(32).optional(),
  }),
  z.object({
    action: z.literal("spin"),
    name: z.string().max(120).optional(),
  }),
  z.object({
    action: z.literal("scratch"),
    name: z.string().max(120).optional(),
  }),
  z.object({
    action: z.literal("daily_checkin"),
    name: z.string().max(120).optional(),
  }),
  z.object({
    action: z.literal("open_gift_box"),
    name: z.string().max(120).optional(),
    boxIndex: z.number().int().min(0).max(2),
  }),
  z.object({
    action: z.literal("claim_milestone"),
    name: z.string().max(120).optional(),
    tierId: z.string().min(1).max(60),
  }),
  z.object({
    action: z.literal("order_service"),
    name: z.string().max(120).optional(),
    phone: z.string().max(30).optional(),
    serviceSlug: z.string().min(1).max(100),
    serviceTitle: z.string().min(1).max(160),
    originalAmount: z.number().finite().min(0).max(10_000_000).optional(),
    currency: z.string().max(6).optional(),
    couponCode: z.string().max(32).optional(),
    notes: z.string().max(600).optional(),
  }),
]);

export const Route = createFileRoute("/api/rewards/member")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await authorizePushBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        const url = new URL(request.url);
        const nameParam = url.searchParams.get("name")?.trim();
        const proto = request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
        const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host;

        const data = await getMemberRewardsDashboard({
          userId: auth.userId,
          email: auth.email,
          name: nameParam || auth.email.split("@")[0] || "Member",
          origin: `${proto}://${host}`,
        });

        return Response.json(data, { headers: { "cache-control": "no-store" } });
      },

      POST: async ({ request }) => {
        const auth = await authorizePushBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
        }

        const parsed = MemberActionSchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: parsed.error.issues[0]?.message || "Invalid request." },
            { status: 400 },
          );
        }

        const displayName =
          parsed.data.name?.trim() || auth.email.split("@")[0] || "Member";

        if (parsed.data.action === "register_referral") {
          const res = await registerOrAttachMemberReferral({
            userId: auth.userId,
            email: auth.email,
            name: displayName,
            ...(parsed.data.referralCode ? { referralCode: parsed.data.referralCode } : {}),
          });
          return Response.json(res, { headers: { "cache-control": "no-store" } });
        }

        if (parsed.data.action === "spin") {
          const res = await executeMemberSpin({
            userId: auth.userId,
            email: auth.email,
            name: displayName,
          });
          return Response.json(res, {
            status: res.ok ? 200 : 400,
            headers: { "cache-control": "no-store" },
          });
        }

        if (parsed.data.action === "scratch") {
          const res = await executeMemberScratch({
            userId: auth.userId,
            email: auth.email,
            name: displayName,
          });
          return Response.json(res, {
            status: res.ok ? 200 : 400,
            headers: { "cache-control": "no-store" },
          });
        }

        if (parsed.data.action === "daily_checkin") {
          const res = await claimDailyStreak({
            userId: auth.userId,
            email: auth.email,
            name: displayName,
          });
          return Response.json(res, { headers: { "cache-control": "no-store" } });
        }

        if (parsed.data.action === "open_gift_box") {
          const res = await executeMemberGiftBox({
            userId: auth.userId,
            email: auth.email,
            name: displayName,
            boxIndex: parsed.data.boxIndex,
          });
          return Response.json(res, {
            status: res.ok ? 200 : 400,
            headers: { "cache-control": "no-store" },
          });
        }

        if (parsed.data.action === "claim_milestone") {
          const res = await claimMemberMilestone({
            userId: auth.userId,
            email: auth.email,
            name: displayName,
            tierId: parsed.data.tierId,
          });
          return Response.json(res, {
            status: res.ok ? 200 : 400,
            headers: { "cache-control": "no-store" },
          });
        }

        const res = await recordServiceOrderWithDiscount({
          userId: auth.userId,
          email: auth.email,
          name: displayName,
          ...(parsed.data.phone ? { phone: parsed.data.phone } : {}),
          serviceSlug: parsed.data.serviceSlug,
          serviceTitle: parsed.data.serviceTitle,
          originalAmount: parsed.data.originalAmount ?? 0,
          currency: parsed.data.currency || "USD",
          ...(parsed.data.couponCode ? { couponCode: parsed.data.couponCode } : {}),
          ...(parsed.data.notes ? { notes: parsed.data.notes } : {}),
        });
        return Response.json(res, {
          status: res.ok ? 200 : 400,
          headers: { "cache-control": "no-store" },
        });
      },
    },
  },
});
