import type {
  GiftBoxRecord,
  MemberProfileRecord,
  MemberSpinRecord,
  MilestoneClaimRecord,
  ReferralConversionRecord,
  RewardType,
  RewardsStoreState,
  ScratchCardRecord,
  ServiceOrderRecord,
} from "./rewards-helpers.ts";

// Bounded fallback rate-limit cache used ONLY when PostgreSQL RPC isn't deployed yet
const fallbackRateMap = new Map<string, { hits: number; expiresAt: number }>();

let sqlReadyCache: { available: boolean; checkedAt: number } | null = null;
const SQL_PROBE_TTL_MS = 5 * 60_000;

/**
 * Checks once per 5 minutes whether normalized PostgreSQL rewards tables exist.
 * Lets the app run atomically against SQL rows when migrated while falling back
 * gracefully to the encrypted vault if the migration has not been executed yet.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function isRewardsSqlAvailable(db: any | null): Promise<boolean> {
  if (!db) return false;
  if (sqlReadyCache && Date.now() - sqlReadyCache.checkedAt < SQL_PROBE_TTL_MS) {
    return sqlReadyCache.available;
  }
  try {
    const { error } = await db.from("reward_members").select("user_id").limit(1);
    const available = !error;
    sqlReadyCache = { available, checkedAt: Date.now() };
    return available;
  } catch {
    sqlReadyCache = { available: false, checkedAt: Date.now() };
    return false;
  }
}

export function resetRewardsSqlProbeCache(): void {
  sqlReadyCache = null;
}

/**
 * Distributed rate limiter:
 * Uses atomic Postgres RPC `increment_rate_limit` when available, with a bounded
 * in-memory fallback for environments where the SQL migration is not yet applied.
 */
export async function checkDistributedRateLimit(params: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  db: any | null;
  key: string;
  windowSec: number;
  maxHits: number;
}): Promise<{ allowed: boolean; hits: number }> {
  const safeKey = params.key.slice(0, 180);
  const windowSec = Math.max(1, Math.round(params.windowSec));
  const maxHits = Math.max(1, Math.round(params.maxHits));

  if (params.db) {
    try {
      const { data, error } = await params.db.rpc("increment_rate_limit", {
        p_key: safeKey,
        p_window_sec: windowSec,
      });
      if (!error && typeof data === "number") {
        return { allowed: data <= maxHits, hits: data };
      }
    } catch {
      // Fall through cleanly to bounded memory fallback
    }
  }

  const now = Date.now();
  const entry = fallbackRateMap.get(safeKey);
  if (!entry || entry.expiresAt <= now) {
    fallbackRateMap.set(safeKey, { hits: 1, expiresAt: now + windowSec * 1000 });
    if (fallbackRateMap.size > 500) {
      const oldest = fallbackRateMap.keys().next().value;
      if (oldest) fallbackRateMap.delete(oldest);
    }
    return { allowed: 1 <= maxHits, hits: 1 };
  }
  entry.hits += 1;
  return { allowed: entry.hits <= maxHits, hits: entry.hits };
}

function mapMemberRow(r: Record<string, unknown>): MemberProfileRecord {
  return {
    userId: String(r["user_id"] ?? ""),
    email: String(r["email"] ?? ""),
    name: String(r["name"] ?? "Member"),
    referralCode: String(r["referral_code"] ?? ""),
    ...(r["referred_by_code"] ? { referredByCode: String(r["referred_by_code"]) } : {}),
    ...(r["referred_by_email"] ? { referredByEmail: String(r["referred_by_email"]) } : {}),
    ...(r["referred_by_name"] ? { referredByName: String(r["referred_by_name"]) } : {}),
    referralDiscountPct: Number(r["referral_discount_pct"] ?? 0),
    bonusSpins: Number(r["bonus_spins"] ?? 0),
    streakDays: Number(r["streak_days"] ?? 0),
    ...(r["last_check_in_date"] ? { lastCheckInDate: String(r["last_check_in_date"]) } : {}),
    claimedMilestones: Array.isArray(r["claimed_milestones"])
      ? (r["claimed_milestones"] as MilestoneClaimRecord[])
      : [],
    createdAt: String(r["created_at"] ?? new Date().toISOString()),
    updatedAt: String(r["updated_at"] ?? new Date().toISOString()),
  };
}

function mapSpinRow(r: Record<string, unknown>): MemberSpinRecord {
  return {
    id: String(r["id"] ?? ""),
    userId: String(r["user_id"] ?? ""),
    email: String(r["email"] ?? ""),
    name: String(r["name"] ?? "Member"),
    prizeId: String(r["prize_id"] ?? ""),
    prizeLabel: String(r["prize_label"] ?? ""),
    rewardType: String(r["reward_type"] ?? "discount_pct") as RewardType,
    value: Number(r["value"] ?? 0),
    couponCode: String(r["coupon_code"] ?? ""),
    wasTargeted: Boolean(r["was_targeted"]),
    claimed: Boolean(r["claimed"]),
    createdAt: String(r["created_at"] ?? new Date().toISOString()),
  };
}

function mapScratchRow(r: Record<string, unknown>): ScratchCardRecord {
  return {
    id: String(r["id"] ?? ""),
    userId: String(r["user_id"] ?? ""),
    email: String(r["email"] ?? ""),
    label: String(r["label"] ?? ""),
    discountPct: Number(r["discount_pct"] ?? 0),
    couponCode: String(r["coupon_code"] ?? ""),
    createdAt: String(r["created_at"] ?? new Date().toISOString()),
  };
}

function mapGiftBoxRow(r: Record<string, unknown>): GiftBoxRecord {
  return {
    id: String(r["id"] ?? ""),
    userId: String(r["user_id"] ?? ""),
    email: String(r["email"] ?? ""),
    name: String(r["name"] ?? "Member"),
    boxIndex: Number(r["box_index"] ?? 0),
    prizeId: String(r["prize_id"] ?? ""),
    prizeLabel: String(r["prize_label"] ?? ""),
    rewardType: String(r["reward_type"] ?? "discount_pct") as RewardType,
    value: Number(r["value"] ?? 0),
    couponCode: String(r["coupon_code"] ?? ""),
    wasTargeted: Boolean(r["was_targeted"]),
    createdAt: String(r["created_at"] ?? new Date().toISOString()),
  };
}

function mapConversionRow(r: Record<string, unknown>): ReferralConversionRecord {
  const statusRaw = String(r["status"] ?? "signed_up");
  const status =
    statusRaw === "service_ordered" || statusRaw === "reward_credited"
      ? statusRaw
      : "signed_up";
  return {
    id: String(r["id"] ?? ""),
    code: String(r["code"] ?? ""),
    ...(r["referrer_user_id"] ? { referrerUserId: String(r["referrer_user_id"]) } : {}),
    referrerEmail: String(r["referrer_email"] ?? ""),
    referrerName: String(r["referrer_name"] ?? "Partner"),
    referredUserId: String(r["referred_user_id"] ?? ""),
    referredEmail: String(r["referred_email"] ?? ""),
    referredName: String(r["referred_name"] ?? "Member"),
    discountPct: Number(r["discount_pct"] ?? 0),
    referrerRewardPct: Number(r["referrer_reward_pct"] ?? 0),
    ...(r["service_slug"] ? { serviceSlug: String(r["service_slug"]) } : {}),
    ...(r["service_title"] ? { serviceTitle: String(r["service_title"]) } : {}),
    ...(r["quoted_amount"] !== null && r["quoted_amount"] !== undefined
      ? { quotedAmount: Number(r["quoted_amount"]) }
      : {}),
    ...(r["discounted_amount"] !== null && r["discounted_amount"] !== undefined
      ? { discountedAmount: Number(r["discounted_amount"]) }
      : {}),
    ...(r["currency"] ? { currency: String(r["currency"]) } : {}),
    status,
    createdAt: String(r["created_at"] ?? new Date().toISOString()),
    ...(r["ordered_at"] ? { orderedAt: String(r["ordered_at"]) } : {}),
  };
}

function mapOrderRow(r: Record<string, unknown>): ServiceOrderRecord {
  return {
    id: String(r["id"] ?? ""),
    userId: String(r["user_id"] ?? ""),
    email: String(r["email"] ?? ""),
    name: String(r["name"] ?? "Member"),
    serviceSlug: String(r["service_slug"] ?? ""),
    serviceTitle: String(r["service_title"] ?? ""),
    originalAmount: Number(r["original_amount"] ?? 0),
    discountPct: Number(r["discount_pct"] ?? 0),
    discountAmount: Number(r["discount_amount"] ?? 0),
    finalAmount: Number(r["final_amount"] ?? 0),
    currency: String(r["currency"] ?? "USD"),
    ...(r["referral_code_used"] ? { referralCodeUsed: String(r["referral_code_used"]) } : {}),
    ...(r["coupon_code_used"] ? { couponCodeUsed: String(r["coupon_code_used"]) } : {}),
    ...(r["notes"] ? { notes: String(r["notes"]) } : {}),
    createdAt: String(r["created_at"] ?? new Date().toISOString()),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function loadRewardsStateFromSql(db: any): Promise<RewardsStoreState | null> {
  try {
    const [mRes, spRes, scRes, gbRes, cvRes, oRes] = await Promise.all([
      db.from("reward_members").select("*").order("created_at", { ascending: false }).limit(2000),
      db.from("reward_spins").select("*").order("created_at", { ascending: false }).limit(3000),
      db.from("reward_scratches").select("*").order("created_at", { ascending: false }).limit(3000),
      db.from("reward_gift_boxes").select("*").order("created_at", { ascending: false }).limit(3000),
      db.from("reward_conversions").select("*").order("created_at", { ascending: false }).limit(3000),
      db.from("service_orders").select("*").order("created_at", { ascending: false }).limit(2000),
    ]);
    if (mRes.error || spRes.error || scRes.error || gbRes.error || cvRes.error || oRes.error) {
      return null;
    }
    return {
      members: (mRes.data ?? []).map((r: Record<string, unknown>) => mapMemberRow(r)),
      spins: (spRes.data ?? []).map((r: Record<string, unknown>) => mapSpinRow(r)),
      scratches: (scRes.data ?? []).map((r: Record<string, unknown>) => mapScratchRow(r)),
      giftBoxes: (gbRes.data ?? []).map((r: Record<string, unknown>) => mapGiftBoxRow(r)),
      conversions: (cvRes.data ?? []).map((r: Record<string, unknown>) => mapConversionRow(r)),
      orders: (oRes.data ?? []).map((r: Record<string, unknown>) => mapOrderRow(r)),
    };
  } catch {
    return null;
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function syncRewardsStateToSql(db: any, state: RewardsStoreState): Promise<boolean> {
  try {
    const ops: Array<Promise<{ error: unknown }>> = [];
    if (state.members.length > 0) {
      ops.push(
        db.from("reward_members").upsert(
          state.members.slice(0, 500).map((m) => ({
            user_id: m.userId,
            email: m.email.toLowerCase(),
            name: m.name,
            referral_code: m.referralCode,
            referred_by_code: m.referredByCode ?? null,
            referred_by_email: m.referredByEmail ?? null,
            referred_by_name: m.referredByName ?? null,
            referral_discount_pct: m.referralDiscountPct,
            bonus_spins: m.bonusSpins,
            streak_days: m.streakDays,
            last_check_in_date: m.lastCheckInDate ?? null,
            claimed_milestones: m.claimedMilestones ?? [],
            created_at: m.createdAt,
            updated_at: m.updatedAt,
          })),
          { onConflict: "user_id" },
        ),
      );
    }
    if (state.spins.length > 0) {
      ops.push(
        db.from("reward_spins").upsert(
          state.spins.slice(0, 500).map((s) => ({
            id: s.id,
            user_id: s.userId,
            email: s.email.toLowerCase(),
            name: s.name,
            prize_id: s.prizeId,
            prize_label: s.prizeLabel,
            reward_type: s.rewardType,
            value: s.value,
            coupon_code: s.couponCode,
            was_targeted: s.wasTargeted,
            claimed: s.claimed,
            created_at: s.createdAt,
          })),
          { onConflict: "id" },
        ),
      );
    }
    if (state.scratches.length > 0) {
      ops.push(
        db.from("reward_scratches").upsert(
          state.scratches.slice(0, 500).map((sc) => ({
            id: sc.id,
            user_id: sc.userId,
            email: sc.email.toLowerCase(),
            label: sc.label,
            discount_pct: sc.discountPct,
            coupon_code: sc.couponCode,
            created_at: sc.createdAt,
          })),
          { onConflict: "id" },
        ),
      );
    }
    if (state.giftBoxes.length > 0) {
      ops.push(
        db.from("reward_gift_boxes").upsert(
          state.giftBoxes.slice(0, 500).map((g) => ({
            id: g.id,
            user_id: g.userId,
            email: g.email.toLowerCase(),
            name: g.name,
            box_index: g.boxIndex,
            prize_id: g.prizeId,
            prize_label: g.prizeLabel,
            reward_type: g.rewardType,
            value: g.value,
            coupon_code: g.couponCode,
            was_targeted: g.wasTargeted,
            created_at: g.createdAt,
          })),
          { onConflict: "id" },
        ),
      );
    }
    if (state.conversions.length > 0) {
      ops.push(
        db.from("reward_conversions").upsert(
          state.conversions.slice(0, 500).map((c) => ({
            id: c.id,
            code: c.code,
            referrer_user_id: c.referrerUserId ?? null,
            referrer_email: c.referrerEmail.toLowerCase(),
            referrer_name: c.referrerName,
            referred_user_id: c.referredUserId,
            referred_email: c.referredEmail.toLowerCase(),
            referred_name: c.referredName,
            discount_pct: c.discountPct,
            referrer_reward_pct: c.referrerRewardPct,
            service_slug: c.serviceSlug ?? null,
            service_title: c.serviceTitle ?? null,
            quoted_amount: c.quotedAmount ?? null,
            discounted_amount: c.discountedAmount ?? null,
            currency: c.currency ?? null,
            status: c.status,
            created_at: c.createdAt,
            ordered_at: c.orderedAt ?? null,
          })),
          { onConflict: "id" },
        ),
      );
    }
    if (state.orders.length > 0) {
      ops.push(
        db.from("service_orders").upsert(
          state.orders.slice(0, 500).map((o) => ({
            id: o.id,
            user_id: o.userId,
            email: o.email.toLowerCase(),
            name: o.name,
            service_slug: o.serviceSlug,
            service_title: o.serviceTitle,
            original_amount: o.originalAmount,
            discount_pct: o.discountPct,
            discount_amount: o.discountAmount,
            final_amount: o.finalAmount,
            currency: o.currency,
            referral_code_used: o.referralCodeUsed ?? null,
            coupon_code_used: o.couponCodeUsed ?? null,
            notes: o.notes ?? null,
            created_at: o.createdAt,
          })),
          { onConflict: "id" },
        ),
      );
    }
    const results = await Promise.all(ops);
    return results.every((res) => !res.error);
  } catch {
    return false;
  }
}
