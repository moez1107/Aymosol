import crypto from "node:crypto";
import { decryptSecret, encryptSecret } from "./backup-crypto.server.ts";
import { getSecuritySecret } from "./admin-security-crypto.server.ts";
import { sendUnifiedEmail } from "./integrations.server.ts";
import { loadReferralStore } from "./growth-ops.server.ts";
import { generateReferralCode, normalizeReferralCode } from "./growth-ops-helpers.ts";
import { sendPushToRole } from "./web-push.server.ts";
import {
  buildSafeSocialProofEvents,
  computeBestDiscountPct,
  computeDiscountedAmount,
  computeLeaderboard,
  computeMilestoneProgress,
  DEFAULT_MILESTONE_TIERS,
  DEFAULT_REWARDS_CONFIG,
  EMPTY_REWARDS_STATE,
  generateCouponCode,
  getTodayUtcIso,
  getYesterdayUtcIso,
  normalizePromoCode,
  resolveSpinPrize,
  toPublicRewardsConfig,
  type GiftBoxRecord,
  type LeaderboardEntry,
  type MemberProfileRecord,
  type MemberSpinRecord,
  type MilestoneClaimRecord,
  type PublicRewardsConfig,
  type ReferralConversionRecord,
  type RewardsConfig,
  type RewardsStoreState,
  type ScratchCardRecord,
  type ServiceOrderRecord,
  type SocialProofEvent,
} from "./rewards-helpers.ts";
import {
  getSupabaseServerConfigIssue,
  isSupabaseServerReady,
} from "../integrations/supabase/server-env.ts";
import {
  checkDistributedRateLimit,
  isRewardsSqlAvailable,
  loadRewardsStateFromSql,
  syncRewardsStateToSql,
} from "./rewards-db.server.ts";

const REWARDS_CONFIG_KEY = "REWARDS_CONFIG_JSON";
const REWARDS_STATE_KEY = "REWARDS_STATE_JSON";
const DEFAULT_ORIGIN = "https://www.aymo.digital";

function escHtml(s: string): string {
  return String(s || "")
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

async function readVaultJson<T>(key: string, fallback: T): Promise<T> {
  const db = await getAdminDb();
  if (!db) return fallback;
  try {
    const { data, error } = await db
      .from("integration_credentials")
      .select("secret_enc, enabled")
      .eq("key", key)
      .maybeSingle();
    if (error || !data?.enabled || !data.secret_enc) return fallback;
    const raw = decryptSecret(String(data.secret_enc), getSecuritySecret()).toString("utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeVaultJson(params: {
  key: string;
  label: string;
  value: unknown;
  hint: string;
  userId?: string | null;
}): Promise<boolean> {
  const db = await getAdminDb();
  if (!db) return false;
  try {
    const secretEnc = encryptSecret(JSON.stringify(params.value), getSecuritySecret());
    const { error } = await db.from("integration_credentials").upsert({
      key: params.key,
      category: "automation",
      label: params.label,
      secret_enc: secretEnc,
      masked_hint: params.hint,
      is_secret: true,
      enabled: true,
      updated_by: params.userId ?? null,
      updated_at: new Date().toISOString(),
    });
    return !error;
  } catch {
    return false;
  }
}

export async function loadRewardsConfig(): Promise<RewardsConfig> {
  const stored = await readVaultJson<Partial<RewardsConfig>>(
    REWARDS_CONFIG_KEY,
    DEFAULT_REWARDS_CONFIG,
  );
  return {
    enabled: stored.enabled !== false,
    showFloatingButton: stored.showFloatingButton !== false,
    showScratchCard: stored.showScratchCard !== false,
    showStreakBonus: stored.showStreakBonus !== false,
    maxSpinsPerUser:
      typeof stored.maxSpinsPerUser === "number" && stored.maxSpinsPerUser >= 1 && stored.maxSpinsPerUser <= 20
        ? Math.round(stored.maxSpinsPerUser)
        : DEFAULT_REWARDS_CONFIG.maxSpinsPerUser,
    cooldownHours:
      typeof stored.cooldownHours === "number" && stored.cooldownHours >= 0 && stored.cooldownHours <= 720
        ? Math.round(stored.cooldownHours)
        : DEFAULT_REWARDS_CONFIG.cooldownHours,
    promoHeadline: stored.promoHeadline?.trim() || DEFAULT_REWARDS_CONFIG.promoHeadline,
    promoSubtext: stored.promoSubtext?.trim() || DEFAULT_REWARDS_CONFIG.promoSubtext,
    defaultReferralDiscountPct:
      typeof stored.defaultReferralDiscountPct === "number" &&
      stored.defaultReferralDiscountPct >= 0 &&
      stored.defaultReferralDiscountPct <= 50
        ? Math.round(stored.defaultReferralDiscountPct)
        : DEFAULT_REWARDS_CONFIG.defaultReferralDiscountPct,
    defaultReferrerRewardPct:
      typeof stored.defaultReferrerRewardPct === "number" &&
      stored.defaultReferrerRewardPct >= 0 &&
      stored.defaultReferrerRewardPct <= 50
        ? Math.round(stored.defaultReferrerRewardPct)
        : DEFAULT_REWARDS_CONFIG.defaultReferrerRewardPct,
    updatedAt: stored.updatedAt || DEFAULT_REWARDS_CONFIG.updatedAt,
    prizes:
      Array.isArray(stored.prizes) && stored.prizes.length >= 2
        ? stored.prizes
        : DEFAULT_REWARDS_CONFIG.prizes,
    targetedAssignments: Array.isArray(stored.targetedAssignments)
      ? stored.targetedAssignments
      : [],
    exitIntent: {
      ...DEFAULT_REWARDS_CONFIG.exitIntent,
      ...(stored.exitIntent ?? {}),
    },
    referralModal: {
      ...DEFAULT_REWARDS_CONFIG.referralModal,
      ...(stored.referralModal ?? {}),
    },
    flashOffer: {
      ...DEFAULT_REWARDS_CONFIG.flashOffer,
      ...(stored.flashOffer ?? {}),
    },
    socialProof: {
      ...DEFAULT_REWARDS_CONFIG.socialProof,
      ...(stored.socialProof ?? {}),
    },
    giftBox: {
      ...DEFAULT_REWARDS_CONFIG.giftBox,
      ...(stored.giftBox ?? {}),
    },
    leaderboard: {
      ...DEFAULT_REWARDS_CONFIG.leaderboard,
      ...(stored.leaderboard ?? {}),
    },
    milestones:
      Array.isArray(stored.milestones) && stored.milestones.length > 0
        ? stored.milestones
        : DEFAULT_MILESTONE_TIERS,
  };
}

export async function saveRewardsConfig(
  cfg: RewardsConfig,
  userId?: string | null,
): Promise<{ ok: boolean; error?: string; config?: RewardsConfig }> {
  const clean: RewardsConfig = {
    ...cfg,
    updatedAt: new Date().toISOString(),
  };
  const saved = await writeVaultJson({
    key: REWARDS_CONFIG_KEY,
    label: "Spin Wheel, Referrals & Rewards Config",
    value: clean,
    hint: `${clean.enabled ? "ON" : "OFF"} / ${clean.prizes.length} prizes / ${clean.targetedAssignments.length} targeted`,
    userId: userId ?? null,
  });
  if (!saved) {
    return { ok: false, error: "Could not save rewards configuration to the database vault." };
  }
  return { ok: true, config: clean };
}

export async function loadRewardsState(): Promise<RewardsStoreState> {
  const db = await getAdminDb();
  const sqlAvailable = await isRewardsSqlAvailable(db);
  if (sqlAvailable && db) {
    const sqlState = await loadRewardsStateFromSql(db);
    if (sqlState) {
      const sqlHasRows =
        sqlState.members.length > 0 ||
        sqlState.spins.length > 0 ||
        sqlState.scratches.length > 0 ||
        sqlState.giftBoxes.length > 0 ||
        sqlState.conversions.length > 0 ||
        sqlState.orders.length > 0;
      if (sqlHasRows) return sqlState;
    }
  }
  const stored = await readVaultJson<Partial<RewardsStoreState>>(
    REWARDS_STATE_KEY,
    EMPTY_REWARDS_STATE,
  );
  const vaultState: RewardsStoreState = {
    members: Array.isArray(stored.members) ? stored.members : [],
    spins: Array.isArray(stored.spins) ? stored.spins : [],
    scratches: Array.isArray(stored.scratches) ? stored.scratches : [],
    giftBoxes: Array.isArray(stored.giftBoxes) ? stored.giftBoxes : [],
    conversions: Array.isArray(stored.conversions) ? stored.conversions : [],
    orders: Array.isArray(stored.orders) ? stored.orders : [],
  };
  if (sqlAvailable && db && (vaultState.members.length > 0 || vaultState.conversions.length > 0)) {
    void syncRewardsStateToSql(db, vaultState).catch(() => {});
  }
  return vaultState;
}

async function saveRewardsState(state: RewardsStoreState, userId?: string | null): Promise<boolean> {
  const boundedState: RewardsStoreState = {
    members: state.members.slice(0, 2000),
    spins: state.spins.slice(0, 3000),
    scratches: state.scratches.slice(0, 3000),
    giftBoxes: state.giftBoxes.slice(0, 3000),
    conversions: state.conversions.slice(0, 3000),
    orders: state.orders.slice(0, 2000),
  };
  const db = await getAdminDb();
  const sqlAvailable = await isRewardsSqlAvailable(db);
  const [vaultOk, sqlOk] = await Promise.all([
    writeVaultJson({
      key: REWARDS_STATE_KEY,
      label: "Member Rewards, Spins & Referral Conversions",
      value: boundedState,
      hint: `${state.members.length} members / ${state.conversions.length} referrals / ${state.spins.length} spins / ${state.giftBoxes.length} boxes`,
      userId: userId ?? null,
    }),
    sqlAvailable && db ? syncRewardsStateToSql(db, boundedState) : Promise.resolve(false),
  ]);
  return sqlAvailable ? sqlOk || vaultOk : vaultOk;
}

export async function getPublicRewardsSummary(): Promise<PublicRewardsConfig> {
  const cfg = await loadRewardsConfig();
  return toPublicRewardsConfig(cfg);
}

/**
 * Resolves a referral code against BOTH the new public member registry
 * AND the existing Client Portal referral store (`growth-ops.server.ts`).
 */
export async function lookupReferralCode(rawCode: string): Promise<{
  valid: boolean;
  code?: string;
  referrerFirstName?: string;
  referrerFullName?: string;
  referrerEmail?: string;
  referrerUserId?: string;
  discountPct: number;
  rewardPct: number;
}> {
  const clean = normalizeReferralCode(rawCode);
  const cfg = await loadRewardsConfig();
  if (!clean) return { valid: false, discountPct: 0, rewardPct: 0 };

  const state = await loadRewardsState();
  const member = state.members.find((m) => normalizeReferralCode(m.referralCode) === clean);
  if (member) {
    return {
      valid: true,
      code: clean,
      referrerFirstName: member.name.split(/\s+/)[0] || "Partner",
      referrerFullName: member.name,
      referrerEmail: member.email,
      referrerUserId: member.userId,
      discountPct: cfg.defaultReferralDiscountPct,
      rewardPct: cfg.defaultReferrerRewardPct,
    };
  }

  // Fallback check against existing Client Portal referral codes
  const clientStore = await loadReferralStore();
  const clientRef = clientStore.codes.find((c) => normalizeReferralCode(c.code) === clean);
  if (clientRef) {
    return {
      valid: true,
      code: clean,
      referrerFirstName: clientRef.clientName.split(/\s+/)[0] || "Partner",
      referrerFullName: clientRef.clientName,
      referrerEmail: clientRef.clientEmail,
      referrerUserId: clientRef.clientId,
      discountPct: cfg.defaultReferralDiscountPct,
      rewardPct: clientRef.ratePct || cfg.defaultReferrerRewardPct,
    };
  }

  return { valid: false, discountPct: 0, rewardPct: 0 };
}

function ensureMemberRecord(params: {
  state: RewardsStoreState;
  userId: string;
  email: string;
  name: string;
}): { member: MemberProfileRecord; created: boolean } {
  const emailLower = params.email.trim().toLowerCase();
  const existing = params.state.members.find(
    (m) => m.userId === params.userId || m.email.toLowerCase() === emailLower,
  );
  if (existing) {
    if (params.name && params.name.trim() && existing.name !== params.name.trim()) {
      existing.name = params.name.trim();
      existing.updatedAt = new Date().toISOString();
    }
    return { member: existing, created: false };
  }

  let code = generateReferralCode(params.name, params.userId);
  let tries = 0;
  while (
    params.state.members.some((m) => m.referralCode === code) &&
    tries < 20
  ) {
    code = generateReferralCode(params.name, crypto.randomBytes(2).toString("hex"));
    tries += 1;
  }

  const created: MemberProfileRecord = {
    userId: params.userId,
    email: emailLower,
    name: params.name.trim() || emailLower.split("@")[0] || "Member",
    referralCode: code,
    referralDiscountPct: 0,
    bonusSpins: 0,
    streakDays: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  params.state.members.unshift(created);
  return { member: created, created: true };
}

export async function registerOrAttachMemberReferral(params: {
  userId: string;
  email: string;
  name: string;
  referralCode?: string;
}): Promise<{ ok: boolean; member: MemberProfileRecord; applied: boolean; message: string }> {
  const state = await loadRewardsState();
  const { member, created } = ensureMemberRecord({
    state,
    userId: params.userId,
    email: params.email,
    name: params.name,
  });

  let applied = false;
  let message = "Welcome to your AYMO Rewards & Referral account!";
  const cleanRef = normalizeReferralCode(params.referralCode);

  if (cleanRef && !member.referredByCode) {
    const refInfo = await lookupReferralCode(cleanRef);
    if (!refInfo.valid || !refInfo.code) {
      message = "Referral code was not recognized, but your account is ready.";
    } else if (refInfo.referrerEmail?.toLowerCase() === member.email.toLowerCase()) {
      message = "You cannot apply your own referral code.";
    } else {
      member.referredByCode = refInfo.code;
      if (refInfo.referrerEmail) member.referredByEmail = refInfo.referrerEmail;
      if (refInfo.referrerFullName) member.referredByName = refInfo.referrerFullName;
      member.referralDiscountPct = refInfo.discountPct;
      member.updatedAt = new Date().toISOString();
      applied = true;
      message = `Referral applied! You unlocked ${refInfo.discountPct}% OFF your first service.`;

      // Log conversion record for referrer & admin visibility
      const alreadyLogged = state.conversions.some(
        (c) =>
          c.referredEmail.toLowerCase() === member.email.toLowerCase() &&
          c.code === refInfo.code,
      );
      if (!alreadyLogged) {
        const conv: ReferralConversionRecord = {
          id: `conv-${crypto.randomBytes(6).toString("hex")}`,
          code: refInfo.code,
          ...(refInfo.referrerUserId ? { referrerUserId: refInfo.referrerUserId } : {}),
          referrerEmail: refInfo.referrerEmail || "",
          referrerName: refInfo.referrerFullName || "Partner",
          referredUserId: member.userId,
          referredEmail: member.email,
          referredName: member.name,
          discountPct: refInfo.discountPct,
          referrerRewardPct: refInfo.rewardPct,
          status: "signed_up",
          createdAt: new Date().toISOString(),
        };
        state.conversions.unshift(conv);

        // Notify referrer by email asynchronously
        if (refInfo.referrerEmail) {
          void sendUnifiedEmail({
            to: refInfo.referrerEmail,
            subject: `${member.name} just signed up with your referral code ${refInfo.code}`,
            html: `
              <div style="font-family:Manrope,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px">
                <h2 style="color:#1e1b4b;margin:0 0 8px">New Referral Signup!</h2>
                <p style="color:#475569;font-size:14px;line-height:1.6">
                  Great news <strong>${escHtml(refInfo.referrerFirstName || "Partner")}</strong> —
                  <strong>${escHtml(member.name)}</strong> just joined AYMO Digital using your referral code
                  <strong style="color:#7C3AED">${escHtml(refInfo.code)}</strong>.
                </p>
                <p style="color:#475569;font-size:14px;line-height:1.6">
                  They received <strong>${refInfo.discountPct}% OFF</strong> their first service. As soon as they place an order, you'll receive an update and earn <strong>${refInfo.rewardPct}%</strong> partner reward.
                </p>
                <a href="${DEFAULT_ORIGIN}/rewards" style="display:inline-block;margin-top:14px;padding:11px 22px;background:#7C3AED;color:#fff;text-decoration:none;border-radius:999px;font-weight:700;font-size:13px">Track Your Referrals</a>
              </div>
            `,
          }).catch(() => {});
        }
      }
    }
  }

  if (created || applied) {
    await saveRewardsState(state, params.userId);
  }
  return { ok: true, member, applied, message };
}

function getSpinAllowance(params: {
  config: RewardsConfig;
  member: MemberProfileRecord;
  spins: MemberSpinRecord[];
}): { spinsRemaining: number; nextSpinAt: string | null } {
  const mySpins = params.spins.filter(
    (s) => s.userId === params.member.userId || s.email.toLowerCase() === params.member.email.toLowerCase(),
  );
  const totalAllowed = params.config.maxSpinsPerUser + Math.max(0, params.member.bonusSpins || 0);
  const remainingRaw = Math.max(0, totalAllowed - mySpins.length);

  if (params.config.cooldownHours > 0 && mySpins.length > 0 && remainingRaw === 0) {
    const latestMs = new Date(mySpins[0]!.createdAt).getTime();
    const cooldownMs = params.config.cooldownHours * 3_600_000;
    if (Date.now() - latestMs >= cooldownMs) {
      return { spinsRemaining: 1, nextSpinAt: null };
    }
    return {
      spinsRemaining: 0,
      nextSpinAt: new Date(latestMs + cooldownMs).toISOString(),
    };
  }

  return { spinsRemaining: remainingRaw, nextSpinAt: null };
}

export async function getMemberRewardsDashboard(params: {
  userId: string;
  email: string;
  name: string;
  origin?: string;
}) {
  const [cfg, state] = await Promise.all([loadRewardsConfig(), loadRewardsState()]);
  const { member, created } = ensureMemberRecord({
    state,
    userId: params.userId,
    email: params.email,
    name: params.name,
  });
  if (created) {
    await saveRewardsState(state, params.userId);
  }

  const emailLower = member.email.toLowerCase();
  const mySpins = state.spins.filter(
    (s) => s.userId === member.userId || s.email.toLowerCase() === emailLower,
  );
  const myScratches = state.scratches.filter(
    (sc) => sc.userId === member.userId || sc.email.toLowerCase() === emailLower,
  );
  const myGiftBoxes = state.giftBoxes.filter(
    (g) => g.userId === member.userId || g.email.toLowerCase() === emailLower,
  );
  const myOrders = state.orders.filter(
    (o) => o.userId === member.userId || o.email.toLowerCase() === emailLower,
  );
  const myReferrals = state.conversions.filter(
    (c) =>
      c.code === member.referralCode ||
      c.referrerEmail.toLowerCase() === emailLower,
  );

  const hasPendingTargetedPrize = cfg.targetedAssignments.some(
    (t) => !t.claimed && t.targetEmail.trim().toLowerCase() === emailLower,
  );
  const allowance = getSpinAllowance({ config: cfg, member, spins: state.spins });
  const spinsRemaining =
    hasPendingTargetedPrize && allowance.spinsRemaining === 0
      ? 1
      : allowance.spinsRemaining;

  const today = getTodayUtcIso();
  const scratchedToday = myScratches.some((sc) => sc.createdAt.slice(0, 10) === today);
  const checkedInToday = member.lastCheckInDate === today;

  // Mystery Gift Box cooldown
  const boxCooldownMs = Math.max(1, cfg.giftBox.cooldownHours) * 3_600_000;
  const lastBox = myGiftBoxes[0];
  const lastBoxMs = lastBox ? Date.parse(lastBox.createdAt) : 0;
  const nextGiftBoxMs = lastBoxMs > 0 ? lastBoxMs + boxCooldownMs : 0;
  const giftBoxReady = cfg.giftBox.enabled && (nextGiftBoxMs <= Date.now());
  const nextGiftBoxAt = !giftBoxReady && nextGiftBoxMs > Date.now()
    ? new Date(nextGiftBoxMs).toISOString()
    : null;

  const base = (params.origin || DEFAULT_ORIGIN).replace(/\/+$/, "");
  const referralLink = `${base}/login?ref=${encodeURIComponent(member.referralCode)}`;

  const discount = computeBestDiscountPct({
    referralDiscountPct: member.referralDiscountPct,
    spins: mySpins,
    scratches: myScratches,
    giftBoxes: myGiftBoxes,
    ...(member.claimedMilestones ? { milestoneClaims: member.claimedMilestones } : {}),
  });

  const orderedCount = myReferrals.filter((r) => r.status !== "signed_up").length;
  const milestoneProgress = computeMilestoneProgress({
    orderedReferralsCount: orderedCount,
    tiers: cfg.milestones,
    ...(member.claimedMilestones ? { claimedMilestones: member.claimedMilestones } : {}),
  });
  const leaderboard = cfg.leaderboard.enabled
    ? computeLeaderboard(state.conversions, cfg.leaderboard.limit, member.email)
    : [];

  return {
    ok: true,
    publicConfig: toPublicRewardsConfig(cfg),
    member,
    referralLink,
    activeDiscount: discount,
    spinsRemaining,
    nextSpinAt: hasPendingTargetedPrize ? null : allowance.nextSpinAt,
    scratchedToday,
    checkedInToday,
    giftBoxReady,
    nextGiftBoxAt,
    giftBoxes: myGiftBoxes.slice(0, 15),
    milestoneProgress,
    leaderboard,
    spins: mySpins.slice(0, 20),
    scratches: myScratches.slice(0, 10),
    referrals: myReferrals,
    orders: myOrders.slice(0, 25),
    stats: {
      totalReferrals: myReferrals.length,
      serviceOrdersFromReferrals: orderedCount,
      creditedReferrals: myReferrals.filter((r) => r.status === "reward_credited").length,
    },
  };
}

export async function executeMemberSpin(params: {
  userId: string;
  email: string;
  name: string;
}): Promise<{
  ok: boolean;
  error?: string;
  prizeIndex?: number;
  prize?: MemberSpinRecord;
  spinsRemaining?: number;
}> {
  const [cfg, state] = await Promise.all([loadRewardsConfig(), loadRewardsState()]);
  if (!cfg.enabled) {
    return { ok: false, error: "The Spin Wheel is currently paused by the admin." };
  }

  const { member } = ensureMemberRecord({
    state,
    userId: params.userId,
    email: params.email,
    name: params.name,
  });

  const emailLower = member.email.toLowerCase();
  const hasPendingTargeted = cfg.targetedAssignments.some(
    (t) => !t.claimed && t.targetEmail.trim().toLowerCase() === emailLower,
  );
  const allowance = getSpinAllowance({ config: cfg, member, spins: state.spins });
  if (allowance.spinsRemaining <= 0 && !hasPendingTargeted) {
    return {
      ok: false,
      error: "You have used all available spins. Refer a friend or check back later!",
    };
  }

  const unitRandom = crypto.randomInt(0, 1_000_000) / 1_000_000;
  const resolved = resolveSpinPrize({
    config: cfg,
    userEmail: member.email,
    unitRandom,
  });

  const couponCode =
    resolved.prize.rewardType === "no_prize"
      ? ""
      : generateCouponCode(resolved.prize.couponPrefix, crypto.randomBytes(3).toString("hex"));

  const record: MemberSpinRecord = {
    id: `spin-${crypto.randomBytes(6).toString("hex")}`,
    userId: member.userId,
    email: member.email,
    name: member.name,
    prizeId: resolved.prize.id,
    prizeLabel: resolved.prize.label,
    rewardType: resolved.prize.rewardType,
    value: resolved.prize.value,
    couponCode,
    wasTargeted: Boolean(resolved.targetedAssignmentId),
    claimed: false,
    createdAt: new Date().toISOString(),
  };

  state.spins.unshift(record);
  if (member.bonusSpins > 0 && !resolved.targetedAssignmentId) {
    member.bonusSpins = Math.max(0, member.bonusSpins - 1);
  }
  member.updatedAt = new Date().toISOString();

  // If this spin matched an admin-targeted user assignment, mark it claimed
  if (resolved.targetedAssignmentId) {
    const tIdx = cfg.targetedAssignments.findIndex((t) => t.id === resolved.targetedAssignmentId);
    if (tIdx >= 0) {
      cfg.targetedAssignments[tIdx]!.claimed = true;
      cfg.targetedAssignments[tIdx]!.claimedAt = new Date().toISOString();
      await saveRewardsConfig(cfg, null);
    }
  }

  await saveRewardsState(state, member.userId);

  if (couponCode) {
    void sendUnifiedEmail({
      to: member.email,
      subject: `You won: ${resolved.prize.label} — AYMO Digital`,
      html: `
        <div style="font-family:Manrope,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px">
          <h2 style="color:#1e1b4b;margin:0 0 8px">Congratulations, ${escHtml(member.name)}!</h2>
          <p style="color:#475569;font-size:14px">You just won <strong>${escHtml(resolved.prize.label)}</strong> on the AYMO Spin-the-Wheel.</p>
          <div style="margin:18px 0;padding:16px;background:#f5f3ff;border:1px solid #ddd6fe;border-radius:12px;text-align:center">
            <div style="font-size:11px;font-weight:800;color:#6d28d9;letter-spacing:0.12em">YOUR REWARD CODE</div>
            <div style="margin-top:6px;font-size:22px;font-weight:900;color:#1e1b4b;font-family:monospace">${escHtml(couponCode)}</div>
          </div>
          <p style="color:#64748b;font-size:13px">${escHtml(resolved.prize.description)}</p>
        </div>
      `,
    }).catch(() => {});
  }

  const nextAllowance = getSpinAllowance({ config: cfg, member, spins: state.spins });
  return {
    ok: true,
    prizeIndex: resolved.prizeIndex,
    prize: record,
    spinsRemaining: nextAllowance.spinsRemaining,
  };
}

export async function executeMemberScratch(params: {
  userId: string;
  email: string;
  name: string;
}): Promise<{ ok: boolean; error?: string; scratch?: ScratchCardRecord }> {
  const [cfg, state] = await Promise.all([loadRewardsConfig(), loadRewardsState()]);
  if (!cfg.showScratchCard) {
    return { ok: false, error: "Scratch Card rewards are currently paused." };
  }

  const { member } = ensureMemberRecord({
    state,
    userId: params.userId,
    email: params.email,
    name: params.name,
  });

  const today = getTodayUtcIso();
  const existing = state.scratches.find(
    (sc) => sc.email.toLowerCase() === member.email.toLowerCase() && sc.createdAt.slice(0, 10) === today,
  );
  if (existing) {
    return { ok: true, scratch: existing };
  }

  const options = [
    { label: "5% Off Instant Scratch Voucher", pct: 5, prefix: "SCR5" },
    { label: "7% Off Growth Service Voucher", pct: 7, prefix: "SCR7" },
    { label: "10% Lucky Scratch Discount", pct: 10, prefix: "SCR10" },
  ];
  const pick = options[crypto.randomInt(0, options.length)]!;
  const record: ScratchCardRecord = {
    id: `scr-${crypto.randomBytes(6).toString("hex")}`,
    userId: member.userId,
    email: member.email,
    label: pick.label,
    discountPct: pick.pct,
    couponCode: generateCouponCode(pick.prefix, crypto.randomBytes(2).toString("hex")),
    createdAt: new Date().toISOString(),
  };

  state.scratches.unshift(record);
  await saveRewardsState(state, member.userId);
  return { ok: true, scratch: record };
}

export async function claimDailyStreak(params: {
  userId: string;
  email: string;
  name: string;
}): Promise<{ ok: boolean; streakDays: number; bonusUnlocked: boolean; message: string }> {
  const [cfg, state] = await Promise.all([loadRewardsConfig(), loadRewardsState()]);
  if (!cfg.showStreakBonus) {
    return { ok: false, streakDays: 0, bonusUnlocked: false, message: "Daily check-ins are paused." };
  }

  const { member } = ensureMemberRecord({
    state,
    userId: params.userId,
    email: params.email,
    name: params.name,
  });

  const today = getTodayUtcIso();
  const yesterday = getYesterdayUtcIso();
  if (member.lastCheckInDate === today) {
    return {
      ok: true,
      streakDays: member.streakDays,
      bonusUnlocked: false,
      message: "Already checked in today! Come back tomorrow to keep your streak alive.",
    };
  }

  member.streakDays = member.lastCheckInDate === yesterday ? member.streakDays + 1 : 1;
  member.lastCheckInDate = today;
  let bonusUnlocked = false;
  let message = `Day ${member.streakDays} check-in complete!`;

  if (member.streakDays % 3 === 0) {
    member.bonusSpins = (member.bonusSpins || 0) + 1;
    bonusUnlocked = true;
    message = `Day ${member.streakDays} streak unlocked! You earned +1 bonus Spin-the-Wheel turn!`;
  }

  member.updatedAt = new Date().toISOString();
  await saveRewardsState(state, member.userId);
  return { ok: true, streakDays: member.streakDays, bonusUnlocked, message };
}

export async function recordServiceOrderWithDiscount(params: {
  userId: string;
  email: string;
  name: string;
  phone?: string;
  serviceSlug: string;
  serviceTitle: string;
  originalAmount: number;
  currency: string;
  couponCode?: string;
  notes?: string;
}): Promise<{ ok: boolean; error?: string; order?: ServiceOrderRecord }> {
  const state = await loadRewardsState();
  const { member } = ensureMemberRecord({
    state,
    userId: params.userId,
    email: params.email,
    name: params.name,
  });

  const mySpins = state.spins.filter((s) => s.email.toLowerCase() === member.email.toLowerCase());
  const myScratches = state.scratches.filter((s) => s.email.toLowerCase() === member.email.toLowerCase());
  const myGiftBoxes = state.giftBoxes.filter((g) => g.email.toLowerCase() === member.email.toLowerCase());
  const best = computeBestDiscountPct({
    referralDiscountPct: member.referralDiscountPct,
    spins: mySpins,
    scratches: myScratches,
    giftBoxes: myGiftBoxes,
    ...(member.claimedMilestones ? { milestoneClaims: member.claimedMilestones } : {}),
  });

  const cleanCoupon = normalizePromoCode(params.couponCode);
  let matchedCouponCode: string | undefined = best.bestCouponCode;
  if (cleanCoupon) {
    const matchedSpin = mySpins.find(
      (s) => s.couponCode === cleanCoupon && s.rewardType === "discount_pct",
    );
    const matchedScr = myScratches.find((sc) => sc.couponCode === cleanCoupon);
    const matchedBox = myGiftBoxes.find(
      (gb) => gb.couponCode === cleanCoupon && gb.rewardType === "discount_pct",
    );
    const matchedMs = (member.claimedMilestones ?? []).find((m) => m.couponCode === cleanCoupon);
    if (matchedSpin || matchedScr || matchedBox || matchedMs) {
      matchedCouponCode = cleanCoupon;
    }
  }

  const calc = computeDiscountedAmount(params.originalAmount, best.bestDiscountPct);
  const order: ServiceOrderRecord = {
    id: `ord-${crypto.randomBytes(6).toString("hex")}`,
    userId: member.userId,
    email: member.email,
    name: member.name,
    serviceSlug: params.serviceSlug.slice(0, 100),
    serviceTitle: params.serviceTitle.slice(0, 160),
    originalAmount: calc.original,
    discountPct: calc.discountPct,
    discountAmount: calc.discountAmount,
    finalAmount: calc.finalAmount,
    currency: (params.currency || "USD").toUpperCase().slice(0, 6),
    ...(member.referredByCode ? { referralCodeUsed: member.referredByCode } : {}),
    ...(matchedCouponCode ? { couponCodeUsed: matchedCouponCode } : {}),
    ...(params.notes ? { notes: params.notes.slice(0, 600) } : {}),
    createdAt: new Date().toISOString(),
  };

  state.orders.unshift(order);

  // Update referrer conversion record if member was referred!
  let referrerEmailToNotify: string | undefined;
  let referrerNameToNotify: string | undefined;
  const refCodeUsed = member.referredByCode;
  if (refCodeUsed) {
    const conv = state.conversions.find(
      (c) =>
        c.referredEmail.toLowerCase() === member.email.toLowerCase() &&
        c.code === refCodeUsed,
    );
    if (conv) {
      conv.serviceSlug = order.serviceSlug;
      conv.serviceTitle = order.serviceTitle;
      conv.quotedAmount = order.originalAmount;
      conv.discountedAmount = order.finalAmount;
      conv.currency = order.currency;
      conv.status = "service_ordered";
      conv.orderedAt = order.createdAt;
      referrerEmailToNotify = conv.referrerEmail;
      referrerNameToNotify = conv.referrerName;
    } else if (member.referredByEmail) {
      const cfg = await loadRewardsConfig();
      state.conversions.unshift({
        id: `conv-${crypto.randomBytes(6).toString("hex")}`,
        code: refCodeUsed,
        referrerEmail: member.referredByEmail,
        referrerName: member.referredByName || "Partner",
        referredUserId: member.userId,
        referredEmail: member.email,
        referredName: member.name,
        discountPct: order.discountPct,
        referrerRewardPct: cfg.defaultReferrerRewardPct,
        serviceSlug: order.serviceSlug,
        serviceTitle: order.serviceTitle,
        quotedAmount: order.originalAmount,
        discountedAmount: order.finalAmount,
        currency: order.currency,
        status: "service_ordered",
        createdAt: order.createdAt,
        orderedAt: order.createdAt,
      });
      referrerEmailToNotify = member.referredByEmail;
      referrerNameToNotify = member.referredByName;
    }
  }

  // Also log to CRM leads table when Supabase is ready
  const db = await getAdminDb();
  if (db) {
    try {
      const notesLines = [
        `[SERVICE ORDER: ${order.id}]`,
        `Service: ${order.serviceTitle}`,
        `Discount Applied: ${order.discountPct}% (${order.currency} ${order.discountAmount})`,
        order.referralCodeUsed ? `[REF:${order.referralCodeUsed}]` : "",
        order.couponCodeUsed ? `Coupon: ${order.couponCodeUsed}` : "",
        order.notes || "",
      ]
        .filter(Boolean)
        .join("\n");
      await db.from("leads").insert({
        name: order.name,
        email: order.email,
        phone: params.phone?.trim() || null,
        source: order.referralCodeUsed ? "referral_order" : "member_order",
        stage: "qualified",
        value_usd: order.finalAmount > 0 ? order.finalAmount : null,
        notes: notesLines,
      });
    } catch {
      // Non-fatal; order is safely recorded in rewards state vault
    }
  }

  await saveRewardsState(state, member.userId);

  // Notify Admin via push
  void sendPushToRole({
    roles: ["admin"],
    kind: "new_lead",
    title: `New Member Service Order (${order.discountPct}% off)`,
    body: `${order.name} ordered ${order.serviceTitle}${order.referralCodeUsed ? ` via ref ${order.referralCodeUsed}` : ""}`,
    url: "/admin/rewards",
  }).catch(() => {});

  // Notify Buyer
  void sendUnifiedEmail({
    to: order.email,
    subject: `Order Request Received — ${order.serviceTitle} (${order.discountPct}% Discount Applied)`,
    html: `
      <div style="font-family:Manrope,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px">
        <h2 style="color:#1e1b4b;margin:0 0 8px">Service Order Confirmed!</h2>
        <p style="color:#475569;font-size:14px">Hi <strong>${escHtml(order.name)}</strong>, we received your request for <strong>${escHtml(order.serviceTitle)}</strong>.</p>
        <div style="margin:16px 0;padding:14px;background:#f5f3ff;border-radius:12px;font-size:13px;color:#1e1b4b">
          <div><strong>Order ID:</strong> ${escHtml(order.id)}</div>
          ${order.referralCodeUsed ? `<div><strong>Referral Code Used:</strong> ${escHtml(order.referralCodeUsed)}</div>` : ""}
          ${order.couponCodeUsed ? `<div><strong>Reward Coupon:</strong> ${escHtml(order.couponCodeUsed)}</div>` : ""}
          <div><strong>Discount Applied:</strong> ${order.discountPct}% off</div>
          ${order.originalAmount > 0 ? `<div><strong>Estimated Total:</strong> ${escHtml(order.currency)} ${order.finalAmount.toLocaleString()}</div>` : ""}
        </div>
        <p style="color:#64748b;font-size:13px">Our team will reach out shortly to finalize scope and onboarding.</p>
      </div>
    `,
  }).catch(() => {});

  // Notify Referrer!
  if (referrerEmailToNotify) {
    void sendUnifiedEmail({
      to: referrerEmailToNotify,
      subject: `${order.name} ordered ${order.serviceTitle} using your referral code!`,
      html: `
        <div style="font-family:Manrope,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px">
          <h2 style="color:#1e1b4b;margin:0 0 8px">Your Referral Placed an Order!</h2>
          <p style="color:#475569;font-size:14px;line-height:1.6">
            Awesome news <strong>${escHtml(referrerNameToNotify || "Partner")}</strong>!
            <strong>${escHtml(order.name)}</strong> used your referral code
            <strong style="color:#7C3AED">${escHtml(refCodeUsed || "")}</strong> and just ordered
            <strong>${escHtml(order.serviceTitle)}</strong>.
          </p>
          <p style="color:#475569;font-size:14px">
            They saved <strong>${order.discountPct}%</strong>. Track your reward status live in your dashboard.
          </p>
          <a href="${DEFAULT_ORIGIN}/rewards" style="display:inline-block;margin-top:14px;padding:11px 22px;background:#7C3AED;color:#fff;text-decoration:none;border-radius:999px;font-weight:700;font-size:13px">View Referral Ledger</a>
        </div>
      `,
    }).catch(() => {});
  }

  return { ok: true, order };
}

export async function getAdminRewardsOverview() {
  const [config, state] = await Promise.all([loadRewardsConfig(), loadRewardsState()]);
  return {
    ok: true,
    config,
    members: state.members,
    spins: state.spins,
    scratches: state.scratches,
    conversions: state.conversions,
    orders: state.orders,
    stats: {
      totalMembers: state.members.length,
      totalSpins: state.spins.length,
      targetedPending: config.targetedAssignments.filter((t) => !t.claimed).length,
      referralSignups: state.conversions.length,
      referralOrders: state.conversions.filter((c) => c.status !== "signed_up").length,
      creditedRewards: state.conversions.filter((c) => c.status === "reward_credited").length,
    },
  };
}

export async function updateConversionStatus(
  conversionId: string,
  status: "signed_up" | "service_ordered" | "reward_credited",
  adminUserId?: string,
) {
  const state = await loadRewardsState();
  const conv = state.conversions.find((c) => c.id === conversionId);
  if (!conv) return { ok: false, error: "Conversion record not found." };
  conv.status = status;
  await saveRewardsState(state, adminUserId);
  return { ok: true, conversion: conv };
}

export async function grantBonusSpinsToMember(
  targetEmail: string,
  count: number,
  adminUserId?: string,
) {
  const state = await loadRewardsState();
  const emailLower = targetEmail.trim().toLowerCase();
  const member = state.members.find((m) => m.email.toLowerCase() === emailLower);
  if (!member) {
    return { ok: false, error: "Member has not signed up yet with that email." };
  }
  member.bonusSpins = Math.max(0, (member.bonusSpins || 0) + Math.max(1, Math.min(20, count)));
  member.updatedAt = new Date().toISOString();
  await saveRewardsState(state, adminUserId);
  return { ok: true, member };
}

export async function executeMemberGiftBox(params: {
  userId: string;
  email: string;
  name: string;
  boxIndex: number;
}): Promise<{
  ok: boolean;
  error?: string;
  giftBox?: GiftBoxRecord;
  nextGiftBoxAt?: string;
}> {
  const [cfg, state] = await Promise.all([loadRewardsConfig(), loadRewardsState()]);
  if (!cfg.giftBox.enabled) {
    return { ok: false, error: "Mystery Gift Box is currently paused by the admin." };
  }

  const { member } = ensureMemberRecord({
    state,
    userId: params.userId,
    email: params.email,
    name: params.name,
  });

  const emailLower = member.email.toLowerCase();
  const lastBox = state.giftBoxes.find(
    (g) => g.userId === member.userId || g.email.toLowerCase() === emailLower,
  );
  const cooldownMs = Math.max(1, cfg.giftBox.cooldownHours) * 3_600_000;
  if (lastBox) {
    const unlockAt = Date.parse(lastBox.createdAt) + cooldownMs;
    if (unlockAt > Date.now()) {
      return {
        ok: false,
        error: "You already opened a Mystery Box recently. Check back after the cooldown!",
        nextGiftBoxAt: new Date(unlockAt).toISOString(),
      };
    }
  }

  const unitRandom = crypto.randomInt(0, 1_000_000) / 1_000_000;
  const resolved = resolveSpinPrize({
    config: cfg,
    userEmail: member.email,
    unitRandom,
  });

  const couponCode =
    resolved.prize.rewardType === "no_prize"
      ? ""
      : generateCouponCode(`BOX${resolved.prize.value || ""}`, crypto.randomBytes(3).toString("hex"));

  const safeBoxIndex = Math.max(0, Math.min(2, Math.round(params.boxIndex)));
  const record: GiftBoxRecord = {
    id: `box-${crypto.randomBytes(6).toString("hex")}`,
    userId: member.userId,
    email: member.email,
    name: member.name,
    boxIndex: safeBoxIndex,
    prizeId: resolved.prize.id,
    prizeLabel: resolved.prize.label,
    rewardType: resolved.prize.rewardType,
    value: resolved.prize.value,
    couponCode,
    wasTargeted: Boolean(resolved.targetedAssignmentId),
    createdAt: new Date().toISOString(),
  };

  state.giftBoxes.unshift(record);
  member.updatedAt = new Date().toISOString();

  if (resolved.targetedAssignmentId) {
    const tIdx = cfg.targetedAssignments.findIndex((t) => t.id === resolved.targetedAssignmentId);
    if (tIdx >= 0) {
      cfg.targetedAssignments[tIdx]!.claimed = true;
      cfg.targetedAssignments[tIdx]!.claimedAt = new Date().toISOString();
      await saveRewardsConfig(cfg, null);
    }
  }

  await saveRewardsState(state, member.userId);

  if (couponCode) {
    void sendUnifiedEmail({
      to: member.email,
      subject: `Mystery Box Unlocked: ${resolved.prize.label} — AYMO Digital`,
      html: `
        <div style="font-family:Manrope,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px">
          <h2 style="color:#1e1b4b;margin:0 0 8px">Mystery Gift Box Reward!</h2>
          <p style="color:#475569;font-size:14px">Hi <strong>${escHtml(member.name)}</strong>, Box #${safeBoxIndex + 1} revealed <strong>${escHtml(resolved.prize.label)}</strong>.</p>
          <div style="margin:18px 0;padding:16px;background:#f5f3ff;border:1px solid #ddd6fe;border-radius:12px;text-align:center">
            <div style="font-size:11px;font-weight:800;color:#6d28d9;letter-spacing:0.12em">YOUR VOUCHER CODE</div>
            <div style="margin-top:6px;font-size:22px;font-weight:900;color:#1e1b4b;font-family:monospace">${escHtml(couponCode)}</div>
          </div>
          <p style="color:#64748b;font-size:13px">${escHtml(resolved.prize.description)}</p>
        </div>
      `,
    }).catch(() => {});
  }

  return {
    ok: true,
    giftBox: record,
    nextGiftBoxAt: new Date(Date.now() + cooldownMs).toISOString(),
  };
}

export async function claimMemberMilestone(params: {
  userId: string;
  email: string;
  name: string;
  tierId: string;
}): Promise<{ ok: boolean; error?: string; claim?: MilestoneClaimRecord }> {
  const [cfg, state] = await Promise.all([loadRewardsConfig(), loadRewardsState()]);
  const { member } = ensureMemberRecord({
    state,
    userId: params.userId,
    email: params.email,
    name: params.name,
  });

  const tier = cfg.milestones.find((t) => t.id === params.tierId);
  if (!tier) {
    return { ok: false, error: "Milestone tier not found." };
  }

  const emailLower = member.email.toLowerCase();
  const orderedCount = state.conversions.filter(
    (c) =>
      (c.code === member.referralCode || c.referrerEmail.toLowerCase() === emailLower) &&
      (c.status === "service_ordered" || c.status === "reward_credited"),
  ).length;

  if (orderedCount < tier.requiredOrders) {
    return {
      ok: false,
      error: `You need ${tier.requiredOrders} completed referral order(s) to unlock ${tier.title}.`,
    };
  }

  const existingClaims = member.claimedMilestones ?? [];
  if (existingClaims.some((c) => c.tierId === tier.id)) {
    return { ok: false, error: "This milestone reward has already been claimed." };
  }

  const couponCode =
    tier.discountPct > 0
      ? generateCouponCode(`TIER${tier.discountPct}`, crypto.randomBytes(3).toString("hex"))
      : undefined;

  const claim: MilestoneClaimRecord = {
    tierId: tier.id,
    title: tier.title,
    rewardLabel: tier.rewardLabel,
    bonusSpins: tier.bonusSpins,
    discountPct: tier.discountPct,
    ...(couponCode ? { couponCode } : {}),
    claimedAt: new Date().toISOString(),
  };

  member.bonusSpins = (member.bonusSpins || 0) + Math.max(0, tier.bonusSpins);
  member.claimedMilestones = [claim, ...existingClaims];
  member.updatedAt = new Date().toISOString();

  await saveRewardsState(state, member.userId);

  void sendPushToRole({
    roles: ["admin"],
    kind: "new_lead",
    title: `Milestone Claimed: ${tier.title}`,
    body: `${member.name} unlocked ${tier.rewardLabel} (${orderedCount} referral orders)`,
    url: "/admin/rewards",
  }).catch(() => {});

  void sendUnifiedEmail({
    to: member.email,
    subject: `Milestone Unlocked: ${tier.title} — AYMO Digital`,
    html: `
      <div style="font-family:Manrope,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px">
        <h2 style="color:#1e1b4b;margin:0 0 8px">Congrats, ${escHtml(member.name)}!</h2>
        <p style="color:#475569;font-size:14px">You reached the <strong>${escHtml(tier.title)}</strong> milestone with ${orderedCount} referral order(s)!</p>
        <p style="color:#1e1b4b;font-size:14px"><strong>Reward:</strong> ${escHtml(tier.rewardLabel)}</p>
        ${couponCode ? `<div style="margin:14px 0;padding:14px;background:#f5f3ff;border-radius:12px;text-align:center;font-family:monospace;font-size:20px;font-weight:900;color:#7C3AED">${escHtml(couponCode)}</div>` : ""}
      </div>
    `,
  }).catch(() => {});

  return { ok: true, claim };
}

export async function captureExitIntentLead(params: {
  email: string;
  name?: string;
  sourcePath?: string;
  clientIp?: string;
}): Promise<{ ok: boolean; error?: string; message?: string }> {
  const emailLower = params.email.trim().toLowerCase();
  const db = await getAdminDb();
  const rate = await checkDistributedRateLimit({
    db,
    key: `exit:${params.clientIp || "anon"}:${emailLower}`,
    windowSec: 60,
    maxHits: 1,
  });
  if (!rate.allowed) {
    return {
      ok: true,
      message: "Your request was already received — check your inbox shortly!",
    };
  }

  const cfg = await loadRewardsConfig();
  const safeName = params.name?.trim().slice(0, 100) || emailLower.split("@")[0] || "Visitor";
  const safePath = params.sourcePath?.startsWith("/") ? params.sourcePath.slice(0, 120) : "/";

  if (db) {
    try {
      await db.from("leads").insert({
        name: safeName,
        email: emailLower,
        source: "exit_intent_popup",
        stage: "new",
        notes: `Exit-intent popup claim from ${safePath}\nOffer: ${cfg.exitIntent.headline}`,
      });
    } catch {
      // Non-fatal if DB insert fails; still respond gracefully
    }
  }

  void sendPushToRole({
    roles: ["admin"],
    kind: "new_lead",
    title: "Exit-Intent Lead Captured",
    body: `${safeName} (${emailLower}) claimed from ${safePath}`,
    url: "/admin/crm",
  }).catch(() => {});

  void sendUnifiedEmail({
    to: emailLower,
    subject: "Your Free Audit & Welcome Reward — AYMO Digital",
    html: `
      <div style="font-family:Manrope,Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e2e8f0;border-radius:16px">
        <h2 style="color:#1e1b4b;margin:0 0 8px">Hi ${escHtml(safeName)}, Your Perk Is Ready!</h2>
        <p style="color:#475569;font-size:14px">${escHtml(cfg.exitIntent.subtext)}</p>
        <p style="color:#475569;font-size:14px">Create your free member account to spin the reward wheel, unlock your service discount, and open your Mystery Gift Box.</p>
        <a href="${DEFAULT_ORIGIN}/login" style="display:inline-block;margin-top:14px;padding:11px 22px;background:#7C3AED;color:#fff;text-decoration:none;border-radius:999px;font-weight:700;font-size:13px">Open Rewards &amp; Claim Voucher</a>
      </div>
    `,
  }).catch(() => {});

  return {
    ok: true,
    message: "Sent! Check your inbox or sign in to spin the wheel for an instant discount.",
  };
}

export async function getPublicActivityBundle(): Promise<{
  events: SocialProofEvent[];
  leaderboard: LeaderboardEntry[];
}> {
  const [cfg, state] = await Promise.all([loadRewardsConfig(), loadRewardsState()]);
  const events = buildSafeSocialProofEvents({
    config: cfg.socialProof,
    spins: state.spins,
    giftBoxes: state.giftBoxes,
    orders: state.orders,
    conversions: state.conversions,
    limit: 12,
  });
  const leaderboard = cfg.leaderboard.enabled
    ? computeLeaderboard(state.conversions, cfg.leaderboard.limit)
    : [];
  return { events, leaderboard };
}
