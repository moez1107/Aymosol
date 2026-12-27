import crypto from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authorizeAdminBearer } from "@/lib/backup.server";
import { DEFAULT_REWARDS_CONFIG, type RewardsConfig } from "@/lib/rewards-helpers";
import {
  getAdminRewardsOverview,
  grantBonusSpinsToMember,
  loadRewardsConfig,
  saveRewardsConfig,
  updateConversionStatus,
} from "@/lib/rewards.server";

const PrizeSchema = z.object({
  id: z.string().min(1).max(60),
  label: z.string().min(1).max(120),
  shortLabel: z.string().min(1).max(24),
  colorHex: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  weight: z.number().finite().min(1).max(1000),
  rewardType: z.enum([
    "discount_pct",
    "discount_flat",
    "bonus_credit",
    "free_audit",
    "free_consult",
    "no_prize",
  ]),
  value: z.number().finite().min(0).max(100_000),
  couponPrefix: z.string().max(12),
  active: z.boolean(),
  description: z.string().max(300),
});

const MilestoneTierSchema = z.object({
  id: z.string().min(1).max(40),
  requiredOrders: z.number().int().min(1).max(500),
  title: z.string().min(1).max(80),
  rewardLabel: z.string().min(1).max(140),
  bonusSpins: z.number().int().min(0).max(20),
  discountPct: z.number().finite().min(0).max(50),
  badge: z.string().min(1).max(30),
});

const AdminRewardsActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save_config"),
    config: z.object({
      enabled: z.boolean(),
      showFloatingButton: z.boolean(),
      showScratchCard: z.boolean(),
      showStreakBonus: z.boolean(),
      maxSpinsPerUser: z.number().int().min(1).max(20),
      cooldownHours: z.number().int().min(0).max(720),
      promoHeadline: z.string().min(1).max(220),
      promoSubtext: z.string().max(400),
      defaultReferralDiscountPct: z.number().finite().min(0).max(50),
      defaultReferrerRewardPct: z.number().finite().min(0).max(50),
      prizes: z.array(PrizeSchema).min(2).max(12),
      exitIntent: z
        .object({
          enabled: z.boolean(),
          offerBadge: z.string().min(1).max(60),
          headline: z.string().min(1).max(180),
          subtext: z.string().max(320),
          ctaLabel: z.string().min(1).max(60),
          triggerDelaySec: z.number().int().min(0).max(120),
          cooldownHours: z.number().int().min(1).max(720),
        })
        .optional(),
      referralModal: z
        .object({
          enabled: z.boolean(),
          headline: z.string().min(1).max(160),
          subtext: z.string().max(320),
        })
        .optional(),
      flashOffer: z
        .object({
          enabled: z.boolean(),
          badge: z.string().min(1).max(40),
          headline: z.string().min(1).max(180),
          subtext: z.string().max(260),
          discountPct: z.number().finite().min(0).max(60),
          couponCode: z.string().max(30),
          ctaLabel: z.string().min(1).max(40),
          ctaUrl: z.string().min(1).max(160),
          endsAt: z.string().min(10).max(40),
        })
        .optional(),
      socialProof: z
        .object({
          enabled: z.boolean(),
          intervalSec: z.number().int().min(6).max(120),
          maxPerSession: z.number().int().min(1).max(20),
          showSpins: z.boolean(),
          showGiftBoxes: z.boolean(),
          showOrders: z.boolean(),
          showSignups: z.boolean(),
        })
        .optional(),
      giftBox: z
        .object({
          enabled: z.boolean(),
          headline: z.string().min(1).max(120),
          cooldownHours: z.number().int().min(1).max(720),
        })
        .optional(),
      leaderboard: z
        .object({
          enabled: z.boolean(),
          limit: z.number().int().min(3).max(20),
        })
        .optional(),
      milestones: z.array(MilestoneTierSchema).min(1).max(8).optional(),
    }),
  }),
  z.object({
    action: z.literal("add_target_assignment"),
    targetEmail: z.string().email().max(160),
    prizeId: z.string().min(1).max(60),
    note: z.string().max(240).optional(),
  }),
  z.object({
    action: z.literal("remove_target_assignment"),
    assignmentId: z.string().min(1).max(80),
  }),
  z.object({
    action: z.literal("mark_conversion_status"),
    conversionId: z.string().min(1).max(80),
    status: z.enum(["signed_up", "service_ordered", "reward_credited"]),
  }),
  z.object({
    action: z.literal("grant_bonus_spin"),
    targetEmail: z.string().email().max(160),
    count: z.number().int().min(1).max(10).default(1),
  }),
  z.object({
    action: z.literal("reset_defaults"),
  }),
]);

export const Route = createFileRoute("/api/admin/rewards")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }
        const overview = await getAdminRewardsOverview();
        return Response.json(overview, { headers: { "cache-control": "no-store" } });
      },

      POST: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
        }

        const parsed = AdminRewardsActionSchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: parsed.error.issues[0]?.message || "Invalid request payload." },
            { status: 400 },
          );
        }

        if (parsed.data.action === "reset_defaults") {
          const res = await saveRewardsConfig(
            { ...DEFAULT_REWARDS_CONFIG, updatedAt: new Date().toISOString() },
            auth.userId,
          );
          return Response.json(res, { status: res.ok ? 200 : 500 });
        }

        if (parsed.data.action === "save_config") {
          const existing = await loadRewardsConfig();
          const c = parsed.data.config;
          const next: RewardsConfig = {
            enabled: c.enabled,
            showFloatingButton: c.showFloatingButton,
            showScratchCard: c.showScratchCard,
            showStreakBonus: c.showStreakBonus,
            maxSpinsPerUser: c.maxSpinsPerUser,
            cooldownHours: c.cooldownHours,
            promoHeadline: c.promoHeadline,
            promoSubtext: c.promoSubtext,
            defaultReferralDiscountPct: c.defaultReferralDiscountPct,
            defaultReferrerRewardPct: c.defaultReferrerRewardPct,
            prizes: c.prizes,
            updatedAt: new Date().toISOString(),
            targetedAssignments: existing.targetedAssignments,
            exitIntent: c.exitIntent ?? existing.exitIntent,
            referralModal: c.referralModal ?? existing.referralModal,
            flashOffer: c.flashOffer ?? existing.flashOffer,
            socialProof: c.socialProof ?? existing.socialProof,
            giftBox: c.giftBox ?? existing.giftBox,
            leaderboard: c.leaderboard ?? existing.leaderboard,
            milestones: c.milestones ?? existing.milestones,
          };
          const res = await saveRewardsConfig(next, auth.userId);
          return Response.json(res, { status: res.ok ? 200 : 500 });
        }

        if (parsed.data.action === "add_target_assignment") {
          const { targetEmail, prizeId, note } = parsed.data;
          const cfg = await loadRewardsConfig();
          const prizeExists = cfg.prizes.some((p) => p.id === prizeId);
          if (!prizeExists) {
            return Response.json({ ok: false, error: "Selected prize does not exist." }, { status: 400 });
          }
          const emailLower = targetEmail.trim().toLowerCase();
          // Replace any unclaimed older assignment for the same email
          cfg.targetedAssignments = cfg.targetedAssignments.filter(
            (t) => !(t.targetEmail.toLowerCase() === emailLower && !t.claimed),
          );
          const cleanNote = note?.trim();
          cfg.targetedAssignments.unshift({
            id: `tgt-${crypto.randomBytes(5).toString("hex")}`,
            targetEmail: emailLower,
            prizeId,
            ...(cleanNote ? { note: cleanNote } : {}),
            claimed: false,
            createdAt: new Date().toISOString(),
          });
          const res = await saveRewardsConfig(cfg, auth.userId);
          return Response.json(res, { status: res.ok ? 200 : 500 });
        }

        if (parsed.data.action === "remove_target_assignment") {
          const { assignmentId } = parsed.data;
          const cfg = await loadRewardsConfig();
          cfg.targetedAssignments = cfg.targetedAssignments.filter(
            (t) => t.id !== assignmentId,
          );
          const res = await saveRewardsConfig(cfg, auth.userId);
          return Response.json(res, { status: res.ok ? 200 : 500 });
        }

        if (parsed.data.action === "mark_conversion_status") {
          const res = await updateConversionStatus(
            parsed.data.conversionId,
            parsed.data.status,
            auth.userId,
          );
          return Response.json(res, { status: res.ok ? 200 : 404 });
        }

        const res = await grantBonusSpinsToMember(
          parsed.data.targetEmail,
          parsed.data.count,
          auth.userId,
        );
        return Response.json(res, { status: res.ok ? 200 : 404 });
      },
    },
  },
});
