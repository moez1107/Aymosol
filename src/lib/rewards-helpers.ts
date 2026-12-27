export type RewardType =
  | "discount_pct"
  | "discount_flat"
  | "bonus_credit"
  | "free_audit"
  | "free_consult"
  | "no_prize";

export interface WheelPrize {
  id: string;
  label: string;
  shortLabel: string;
  colorHex: string;
  weight: number;
  rewardType: RewardType;
  value: number;
  couponPrefix: string;
  active: boolean;
  description: string;
}

export interface TargetedPrizeAssignment {
  id: string;
  targetEmail: string;
  prizeId: string;
  note?: string;
  claimed: boolean;
  claimedAt?: string;
  createdAt: string;
}

export interface ExitIntentConfig {
  enabled: boolean;
  offerBadge: string;
  headline: string;
  subtext: string;
  ctaLabel: string;
  triggerDelaySec: number;
  cooldownHours: number;
}

export interface ReferralWelcomeModalConfig {
  enabled: boolean;
  headline: string;
  subtext: string;
}

export interface FlashOfferConfig {
  enabled: boolean;
  badge: string;
  headline: string;
  subtext: string;
  discountPct: number;
  couponCode: string;
  ctaLabel: string;
  ctaUrl: string;
  endsAt: string; // ISO datetime string
}

export interface SocialProofConfig {
  enabled: boolean;
  intervalSec: number;
  maxPerSession: number;
  showSpins: boolean;
  showGiftBoxes: boolean;
  showOrders: boolean;
  showSignups: boolean;
}

export interface MysteryGiftBoxConfig {
  enabled: boolean;
  headline: string;
  cooldownHours: number;
}

export interface MilestoneTier {
  id: string;
  requiredOrders: number;
  title: string;
  rewardLabel: string;
  bonusSpins: number;
  discountPct: number;
  badge: string;
}

export interface LeaderboardConfig {
  enabled: boolean;
  limit: number;
}

export interface GiftBoxRecord {
  id: string;
  userId: string;
  email: string;
  name: string;
  boxIndex: number;
  prizeId: string;
  prizeLabel: string;
  rewardType: RewardType;
  value: number;
  couponCode: string;
  wasTargeted: boolean;
  createdAt: string;
}

export interface MilestoneClaimRecord {
  tierId: string;
  title: string;
  rewardLabel: string;
  bonusSpins: number;
  discountPct: number;
  couponCode?: string;
  claimedAt: string;
}

export interface SocialProofEvent {
  id: string;
  kind: "spin" | "gift_box" | "order" | "referral_signup" | "booking";
  firstName: string;
  summary: string;
  createdAt: string;
}

export interface LeaderboardEntry {
  rank: number;
  firstName: string;
  maskedCode: string;
  totalSignups: number;
  totalOrders: number;
  tierBadge: string;
  isCurrentUser?: boolean;
}

export interface RewardsConfig {
  enabled: boolean; // master Spin Wheel on/off
  showFloatingButton: boolean;
  showScratchCard: boolean;
  showStreakBonus: boolean;
  maxSpinsPerUser: number;
  cooldownHours: number;
  promoHeadline: string;
  promoSubtext: string;
  defaultReferralDiscountPct: number;
  defaultReferrerRewardPct: number;
  updatedAt: string;
  prizes: WheelPrize[];
  targetedAssignments: TargetedPrizeAssignment[];
  exitIntent: ExitIntentConfig;
  referralModal: ReferralWelcomeModalConfig;
  flashOffer: FlashOfferConfig;
  socialProof: SocialProofConfig;
  giftBox: MysteryGiftBoxConfig;
  leaderboard: LeaderboardConfig;
  milestones: MilestoneTier[];
}

export interface PublicRewardsConfig {
  enabled: boolean;
  showFloatingButton: boolean;
  showScratchCard: boolean;
  showStreakBonus: boolean;
  maxSpinsPerUser: number;
  cooldownHours: number;
  promoHeadline: string;
  promoSubtext: string;
  defaultReferralDiscountPct: number;
  defaultReferrerRewardPct: number;
  exitIntent: ExitIntentConfig;
  referralModal: ReferralWelcomeModalConfig;
  flashOffer: FlashOfferConfig;
  socialProof: SocialProofConfig;
  giftBox: MysteryGiftBoxConfig;
  leaderboard: LeaderboardConfig;
  milestones: MilestoneTier[];
  prizes: Array<{
    id: string;
    label: string;
    shortLabel: string;
    colorHex: string;
    rewardType: RewardType;
    value: number;
    description: string;
  }>;
}

export interface MemberSpinRecord {
  id: string;
  userId: string;
  email: string;
  name: string;
  prizeId: string;
  prizeLabel: string;
  rewardType: RewardType;
  value: number;
  couponCode: string;
  wasTargeted: boolean;
  claimed: boolean;
  createdAt: string;
}

export interface ScratchCardRecord {
  id: string;
  userId: string;
  email: string;
  label: string;
  discountPct: number;
  couponCode: string;
  createdAt: string;
}

export interface ReferralConversionRecord {
  id: string;
  code: string;
  referrerUserId?: string;
  referrerEmail: string;
  referrerName: string;
  referredUserId: string;
  referredEmail: string;
  referredName: string;
  discountPct: number;
  referrerRewardPct: number;
  serviceSlug?: string;
  serviceTitle?: string;
  quotedAmount?: number;
  discountedAmount?: number;
  currency?: string;
  status: "signed_up" | "service_ordered" | "reward_credited";
  createdAt: string;
  orderedAt?: string;
}

export interface MemberProfileRecord {
  userId: string;
  email: string;
  name: string;
  referralCode: string;
  referredByCode?: string;
  referredByEmail?: string;
  referredByName?: string;
  referralDiscountPct: number;
  bonusSpins: number;
  streakDays: number;
  lastCheckInDate?: string;
  claimedMilestones?: MilestoneClaimRecord[];
  createdAt: string;
  updatedAt: string;
}

export interface ServiceOrderRecord {
  id: string;
  userId: string;
  email: string;
  name: string;
  serviceSlug: string;
  serviceTitle: string;
  originalAmount: number;
  discountPct: number;
  discountAmount: number;
  finalAmount: number;
  currency: string;
  referralCodeUsed?: string;
  couponCodeUsed?: string;
  notes?: string;
  createdAt: string;
}

export interface RewardsStoreState {
  members: MemberProfileRecord[];
  spins: MemberSpinRecord[];
  scratches: ScratchCardRecord[];
  giftBoxes: GiftBoxRecord[];
  conversions: ReferralConversionRecord[];
  orders: ServiceOrderRecord[];
}

export const DEFAULT_WHEEL_PRIZES: WheelPrize[] = [
  {
    id: "pz-5",
    label: "5% Off Your Next Project",
    shortLabel: "5% OFF",
    colorHex: "#4F46E5",
    weight: 28,
    rewardType: "discount_pct",
    value: 5,
    couponPrefix: "AYMO5",
    active: true,
    description: "Instant 5% discount applied on any website, SEO, or growth service.",
  },
  {
    id: "pz-audit",
    label: "Free Deep SEO & Speed Audit",
    shortLabel: "FREE AUDIT",
    colorHex: "#0EA5E9",
    weight: 22,
    rewardType: "free_audit",
    value: 0,
    couponPrefix: "AUDIT",
    active: true,
    description: "Full technical SEO, Core Web Vitals, and conversion breakdown call.",
  },
  {
    id: "pz-10",
    label: "10% Off First Invoice",
    shortLabel: "10% OFF",
    colorHex: "#7C3AED",
    weight: 22,
    rewardType: "discount_pct",
    value: 10,
    couponPrefix: "AYMO10",
    active: true,
    description: "Save 10% directly on your first project or monthly growth retainer.",
  },
  {
    id: "pz-consult",
    label: "VIP 30-Min Growth Strategy Call",
    shortLabel: "VIP CALL",
    colorHex: "#1E1B4B",
    weight: 16,
    rewardType: "free_consult",
    value: 0,
    couponPrefix: "VIPCALL",
    active: true,
    description: "1-on-1 roadmap session with our senior digital strategy director.",
  },
  {
    id: "pz-15",
    label: "15% Partner Discount Voucher",
    shortLabel: "15% OFF",
    colorHex: "#059669",
    weight: 9,
    rewardType: "discount_pct",
    value: 15,
    couponPrefix: "VIP15",
    active: true,
    description: "Premium 15% savings valid across custom websites, apps & campaigns.",
  },
  {
    id: "pz-20",
    label: "20% Mega Launch Reward",
    shortLabel: "20% MEGA",
    colorHex: "#D97706",
    weight: 3,
    rewardType: "discount_pct",
    value: 20,
    couponPrefix: "MEGA20",
    active: true,
    description: "Our highest rare reward — 20% off your upcoming build with AYMO.",
  },
];

export const DEFAULT_MILESTONE_TIERS: MilestoneTier[] = [
  {
    id: "tier-1",
    requiredOrders: 1,
    title: "Starter Partner",
    rewardLabel: "+1 Bonus Spin & 10% Partner Voucher",
    bonusSpins: 1,
    discountPct: 10,
    badge: "Bronze",
  },
  {
    id: "tier-2",
    requiredOrders: 3,
    title: "Growth Ambassador",
    rewardLabel: "+2 Bonus Spins & 15% Partner Voucher",
    bonusSpins: 2,
    discountPct: 15,
    badge: "Silver",
  },
  {
    id: "tier-3",
    requiredOrders: 5,
    title: "VIP Launch Champion",
    rewardLabel: "+3 Bonus Spins & 20% VIP Voucher",
    bonusSpins: 3,
    discountPct: 20,
    badge: "Gold",
  },
];

export const DEFAULT_REWARDS_CONFIG: RewardsConfig = {
  enabled: true,
  showFloatingButton: true,
  showScratchCard: true,
  showStreakBonus: true,
  maxSpinsPerUser: 1,
  cooldownHours: 24,
  promoHeadline: "Join with a referral code & unlock 10% OFF + a free Spin-the-Wheel reward",
  promoSubtext:
    "Create your free account to claim your welcome discount, share your own partner link, and earn rewards whenever friends order a service.",
  defaultReferralDiscountPct: 10,
  defaultReferrerRewardPct: 10,
  updatedAt: "2026-12-27T00:00:00.000Z",
  prizes: DEFAULT_WHEEL_PRIZES,
  targetedAssignments: [],
  exitIntent: {
    enabled: true,
    offerBadge: "Wait — Before You Leave",
    headline: "Claim a Free Deep SEO & Growth Audit + Welcome Voucher",
    subtext:
      "Leave your email and we will send your instant welcome perk plus a personalized breakdown for your business.",
    ctaLabel: "Claim My Free Audit",
    triggerDelaySec: 8,
    cooldownHours: 24,
  },
  referralModal: {
    enabled: true,
    headline: "You've Been Invited to AYMO Digital!",
    subtext:
      "Create your free account now to lock your friend's discount on any service and unlock a free Spin-the-Wheel reward.",
  },
  flashOffer: {
    enabled: false,
    badge: "FLASH OFFER",
    headline: "Limited-Time 15% OFF Websites, SEO & Restaurant OS",
    subtext: "Book before the countdown ends to lock your launch discount.",
    discountPct: 15,
    couponCode: "FLASH15",
    ctaLabel: "Claim Offer",
    ctaUrl: "/rewards",
    endsAt: "2027-01-05T23:59:00.000Z",
  },
  socialProof: {
    enabled: true,
    intervalSec: 18,
    maxPerSession: 4,
    showSpins: true,
    showGiftBoxes: true,
    showOrders: true,
    showSignups: true,
  },
  giftBox: {
    enabled: true,
    headline: "Pick 1 Mystery Gift Box",
    cooldownHours: 24,
  },
  leaderboard: {
    enabled: true,
    limit: 5,
  },
  milestones: DEFAULT_MILESTONE_TIERS,
};

export const EMPTY_REWARDS_STATE: RewardsStoreState = {
  members: [],
  spins: [],
  scratches: [],
  giftBoxes: [],
  conversions: [],
  orders: [],
};

export const REWARD_TYPE_LABELS: Record<RewardType, string> = {
  discount_pct: "Percentage Discount (%)",
  discount_flat: "Flat Credit Discount",
  bonus_credit: "Bonus Service Credit",
  free_audit: "Free SEO / Speed Audit",
  free_consult: "Free VIP Strategy Call",
  no_prize: "Better Luck Next Time",
};

export function sanitizeHex(raw: string | undefined, fallback = "#7C3AED"): string {
  return raw && /^#[0-9a-fA-F]{6}$/.test(raw) ? raw : fallback;
}

export function normalizePromoCode(raw: string | null | undefined): string {
  if (!raw) return "";
  const clean = raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "")
    .slice(0, 24);
  return clean.length >= 4 ? clean : "";
}

export function generateCouponCode(prefix: string, randomHex: string): string {
  const p = (prefix || "AYMO")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8) || "AYMO";
  const r = (randomHex || "0000").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  return `${p}-${r}`;
}

export function computeDiscountedAmount(
  amount: number,
  discountPct: number,
): { original: number; discountPct: number; discountAmount: number; finalAmount: number } {
  const original = Math.max(0, Number(amount || 0));
  const pct = Math.max(0, Math.min(80, Number(discountPct || 0)));
  const discountAmount = Number(((original * pct) / 100).toFixed(2));
  const finalAmount = Math.max(0, Number((original - discountAmount).toFixed(2)));
  return { original, discountPct: pct, discountAmount, finalAmount };
}

/**
 * Pure server-side spin resolver:
 * 1. If an unclaimed targeted prize assignment matches the user email, award that exact prize.
 * 2. Otherwise pick weighted-randomly from active prizes using provided unit float [0, 1).
 */
export function resolveSpinPrize(params: {
  config: RewardsConfig;
  userEmail: string;
  unitRandom: number;
}): {
  prize: WheelPrize;
  prizeIndex: number;
  targetedAssignmentId?: string;
} {
  const activePrizes = params.config.prizes.filter((p) => p.active);
  const pool = activePrizes.length > 0 ? activePrizes : DEFAULT_WHEEL_PRIZES;
  const emailLower = params.userEmail.trim().toLowerCase();

  const targeted = params.config.targetedAssignments.find(
    (t) => !t.claimed && t.targetEmail.trim().toLowerCase() === emailLower,
  );
  if (targeted) {
    const idx = pool.findIndex((p) => p.id === targeted.prizeId);
    if (idx >= 0) {
      return {
        prize: pool[idx]!,
        prizeIndex: idx,
        targetedAssignmentId: targeted.id,
      };
    }
  }

  const totalWeight = pool.reduce((sum, p) => sum + Math.max(1, Number(p.weight || 1)), 0);
  const clamped = Math.max(0, Math.min(0.999999, params.unitRandom));
  let threshold = clamped * totalWeight;
  for (let i = 0; i < pool.length; i += 1) {
    const w = Math.max(1, Number(pool[i]!.weight || 1));
    threshold -= w;
    if (threshold <= 0) {
      return { prize: pool[i]!, prizeIndex: i };
    }
  }
  return { prize: pool[pool.length - 1]!, prizeIndex: pool.length - 1 };
}

export function computeBestDiscountPct(params: {
  referralDiscountPct?: number;
  spins?: MemberSpinRecord[];
  scratches?: ScratchCardRecord[];
  giftBoxes?: GiftBoxRecord[];
  milestoneClaims?: MilestoneClaimRecord[];
}): {
  bestDiscountPct: number;
  bestSource: "referral" | "spin" | "scratch" | "gift_box" | "milestone" | "none";
  bestCouponCode?: string;
} {
  let best = Math.max(0, Math.min(80, Number(params.referralDiscountPct || 0)));
  let source: "referral" | "spin" | "scratch" | "gift_box" | "milestone" | "none" =
    best > 0 ? "referral" : "none";
  let couponCode: string | undefined;

  for (const s of params.spins ?? []) {
    if (s.rewardType === "discount_pct" && !s.claimed && s.value > best) {
      best = Math.min(80, s.value);
      source = "spin";
      couponCode = s.couponCode;
    }
  }
  for (const sc of params.scratches ?? []) {
    if (sc.discountPct > best) {
      best = Math.min(80, sc.discountPct);
      source = "scratch";
      couponCode = sc.couponCode;
    }
  }
  for (const gb of params.giftBoxes ?? []) {
    if (gb.rewardType === "discount_pct" && gb.value > best) {
      best = Math.min(80, gb.value);
      source = "gift_box";
      couponCode = gb.couponCode;
    }
  }
  for (const mc of params.milestoneClaims ?? []) {
    if (mc.discountPct > best) {
      best = Math.min(80, mc.discountPct);
      source = "milestone";
      couponCode = mc.couponCode;
    }
  }

  return {
    bestDiscountPct: best,
    bestSource: source,
    ...(couponCode ? { bestCouponCode: couponCode } : {}),
  };
}

export function isFlashOfferActive(
  flash: FlashOfferConfig | undefined | null,
  nowMs: number = Date.now(),
): boolean {
  if (!flash || !flash.enabled) return false;
  const endMs = Date.parse(flash.endsAt);
  if (!Number.isFinite(endMs)) return false;
  return endMs > nowMs;
}

export function extractFirstName(fullName: string | undefined | null): string {
  const clean = String(fullName || "").trim();
  if (!clean) return "Member";
  const first = clean.split(/\s+/)[0] || "Member";
  return first.replace(/[^A-Za-z0-9'-]/g, "").slice(0, 24) || "Member";
}

export function maskReferralCode(code: string | undefined | null): string {
  const clean = normalizePromoCode(code);
  if (!clean) return "AYMO-****";
  if (clean.length <= 5) return `${clean.slice(0, 2)}***`;
  return `${clean.slice(0, 4)}••••${clean.slice(-2)}`;
}

export function computeMilestoneProgress(params: {
  orderedReferralsCount: number;
  tiers: MilestoneTier[];
  claimedMilestones?: MilestoneClaimRecord[];
}): {
  orderedReferralsCount: number;
  nextTargetOrders: number;
  progressPct: number;
  tiers: Array<
    MilestoneTier & {
      unlocked: boolean;
      claimed: boolean;
      claimRecord?: MilestoneClaimRecord;
    }
  >;
} {
  const sorted = [...params.tiers].sort((a, b) => a.requiredOrders - b.requiredOrders);
  const claimedMap = new Map((params.claimedMilestones ?? []).map((c) => [c.tierId, c]));
  const maxTarget = sorted[sorted.length - 1]?.requiredOrders ?? 5;
  const nextLocked = sorted.find((t) => params.orderedReferralsCount < t.requiredOrders);
  const nextTargetOrders = nextLocked?.requiredOrders ?? maxTarget;
  const progressPct =
    maxTarget > 0
      ? Math.max(0, Math.min(100, Math.round((params.orderedReferralsCount / maxTarget) * 100)))
      : 0;

  return {
    orderedReferralsCount: params.orderedReferralsCount,
    nextTargetOrders,
    progressPct,
    tiers: sorted.map((t) => {
      const claimRecord = claimedMap.get(t.id);
      return {
        ...t,
        unlocked: params.orderedReferralsCount >= t.requiredOrders,
        claimed: Boolean(claimRecord),
        ...(claimRecord ? { claimRecord } : {}),
      };
    }),
  };
}

export function computeLeaderboard(
  conversions: ReferralConversionRecord[],
  limit = 5,
  currentUserEmail?: string,
): LeaderboardEntry[] {
  const buckets = new Map<
    string,
    {
      email: string;
      firstName: string;
      code: string;
      totalSignups: number;
      totalOrders: number;
    }
  >();

  for (const conv of conversions) {
    const key = conv.referrerEmail.trim().toLowerCase() || conv.code;
    if (!key) continue;
    const existing = buckets.get(key) ?? {
      email: conv.referrerEmail.trim().toLowerCase(),
      firstName: extractFirstName(conv.referrerName),
      code: conv.code,
      totalSignups: 0,
      totalOrders: 0,
    };
    existing.totalSignups += 1;
    if (conv.status === "service_ordered" || conv.status === "reward_credited") {
      existing.totalOrders += 1;
    }
    buckets.set(key, existing);
  }

  const currentLower = currentUserEmail?.trim().toLowerCase() || "";
  const ranked = [...buckets.values()].sort((a, b) => {
    if (b.totalOrders !== a.totalOrders) return b.totalOrders - a.totalOrders;
    return b.totalSignups - a.totalSignups;
  });

  const maxRows = Math.max(1, Math.min(20, Math.round(limit)));
  return ranked.slice(0, maxRows).map((row, idx) => {
    const tierBadge =
      row.totalOrders >= 5
        ? "Gold VIP"
        : row.totalOrders >= 3
          ? "Silver Partner"
          : row.totalOrders >= 1
            ? "Bronze Partner"
            : "Rising";
    return {
      rank: idx + 1,
      firstName: row.firstName,
      maskedCode: maskReferralCode(row.code),
      totalSignups: row.totalSignups,
      totalOrders: row.totalOrders,
      tierBadge,
      ...(currentLower && row.email === currentLower ? { isCurrentUser: true } : {}),
    };
  });
}

export function buildSafeSocialProofEvents(params: {
  config: SocialProofConfig;
  spins?: MemberSpinRecord[];
  giftBoxes?: GiftBoxRecord[];
  orders?: ServiceOrderRecord[];
  conversions?: ReferralConversionRecord[];
  limit?: number;
}): SocialProofEvent[] {
  if (!params.config.enabled) return [];
  const items: SocialProofEvent[] = [];

  if (params.config.showOrders) {
    for (const o of (params.orders ?? []).slice(0, 8)) {
      items.push({
        id: `ord-${o.id}`,
        kind: "order",
        firstName: extractFirstName(o.name),
        summary:
          o.discountPct > 0
            ? `ordered ${o.serviceTitle} with ${o.discountPct}% OFF`
            : `requested ${o.serviceTitle}`,
        createdAt: o.createdAt,
      });
    }
  }

  if (params.config.showSpins) {
    for (const sp of (params.spins ?? []).slice(0, 8)) {
      if (sp.rewardType === "no_prize") continue;
      items.push({
        id: `sp-${sp.id}`,
        kind: "spin",
        firstName: extractFirstName(sp.name),
        summary: `won ${sp.prizeLabel} on the Spin Wheel`,
        createdAt: sp.createdAt,
      });
    }
  }

  if (params.config.showGiftBoxes) {
    for (const gb of (params.giftBoxes ?? []).slice(0, 8)) {
      if (gb.rewardType === "no_prize") continue;
      items.push({
        id: `gb-${gb.id}`,
        kind: "gift_box",
        firstName: extractFirstName(gb.name),
        summary: `unlocked ${gb.prizeLabel} from a Mystery Box`,
        createdAt: gb.createdAt,
      });
    }
  }

  if (params.config.showSignups) {
    for (const cv of (params.conversions ?? []).slice(0, 8)) {
      items.push({
        id: `cv-${cv.id}`,
        kind: "referral_signup",
        firstName: extractFirstName(cv.referredName),
        summary: `joined via referral and unlocked ${cv.discountPct}% OFF`,
        createdAt: cv.createdAt,
      });
    }
  }

  items.sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));
  return items.slice(0, Math.max(1, Math.min(20, params.limit ?? 12)));
}

export function toPublicRewardsConfig(cfg: RewardsConfig): PublicRewardsConfig {
  const active = cfg.prizes.filter((p) => p.active);
  return {
    enabled: cfg.enabled,
    showFloatingButton: cfg.showFloatingButton,
    showScratchCard: cfg.showScratchCard,
    showStreakBonus: cfg.showStreakBonus,
    maxSpinsPerUser: cfg.maxSpinsPerUser,
    cooldownHours: cfg.cooldownHours,
    promoHeadline: cfg.promoHeadline,
    promoSubtext: cfg.promoSubtext,
    defaultReferralDiscountPct: cfg.defaultReferralDiscountPct,
    defaultReferrerRewardPct: cfg.defaultReferrerRewardPct,
    exitIntent: cfg.exitIntent,
    referralModal: cfg.referralModal,
    flashOffer: cfg.flashOffer,
    socialProof: cfg.socialProof,
    giftBox: cfg.giftBox,
    leaderboard: cfg.leaderboard,
    milestones: cfg.milestones,
    prizes: (active.length > 0 ? active : DEFAULT_WHEEL_PRIZES).map((p) => ({
      id: p.id,
      label: p.label,
      shortLabel: p.shortLabel,
      colorHex: sanitizeHex(p.colorHex),
      rewardType: p.rewardType,
      value: p.value,
      description: p.description,
    })),
  };
}

export function getTodayUtcIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getYesterdayUtcIso(): string {
  return new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
}
