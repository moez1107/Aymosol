import { useState } from "react";
import { toast } from "sonner";
import { Award, CheckCircle2, Crown, Loader2, Medal, Trophy } from "lucide-react";
import type {
  LeaderboardEntry,
  MilestoneClaimRecord,
  MilestoneTier,
} from "@/lib/rewards-helpers";

interface MilestonesAndLeaderboardProps {
  milestoneProgress: {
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
  };
  leaderboardEnabled: boolean;
  leaderboard: LeaderboardEntry[];
  onClaimMilestone: (tierId: string) => Promise<{ ok: boolean; error?: string }>;
}

export function MilestonesAndLeaderboard({
  milestoneProgress,
  leaderboardEnabled,
  leaderboard,
  onClaimMilestone,
}: MilestonesAndLeaderboardProps) {
  const [claimingId, setClaimingId] = useState<string | null>(null);

  async function handleClaim(tierId: string) {
    setClaimingId(tierId);
    try {
      const res = await onClaimMilestone(tierId);
      if (!res.ok) {
        toast.error(res.error || "Could not claim milestone reward.");
        return;
      }
      toast.success("Milestone reward claimed! Bonus spins & voucher added.");
    } finally {
      setClaimingId(null);
    }
  }

  return (
    <div className={`grid gap-6 ${leaderboardEnabled ? "lg:grid-cols-[1.2fr_0.8fr]" : ""}`}>
      {/* Referral Milestone Progress Bar */}
      <section className="ios-glass-panel rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#1e1b4b] to-[#7C3AED] text-white">
              <Award className="size-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-espresso sm:text-xl">
                Referral Milestone Rewards
              </h2>
              <p className="text-xs text-muted-foreground">
                Every referred friend who orders a service moves you up a tier.
              </p>
            </div>
          </div>
          <span className="rounded-full bg-primary/10 px-3 py-1 text-xs font-extrabold text-primary tabular-nums">
            {milestoneProgress.orderedReferralsCount} / {milestoneProgress.nextTargetOrders} Orders
          </span>
        </div>

        {/* Visual progress track */}
        <div className="mt-5">
          <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200/80">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#4F46E5] via-[#7C3AED] to-[#059669] transition-all duration-700"
              style={{ width: `${Math.max(4, milestoneProgress.progressPct)}%` }}
            />
          </div>
        </div>

        <div className="mt-5 space-y-3">
          {milestoneProgress.tiers.map((tier) => (
            <div
              key={tier.id}
              className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                tier.claimed
                  ? "border-emerald-200 bg-emerald-50/70"
                  : tier.unlocked
                    ? "border-primary/30 bg-violet-50/80"
                    : "border-border bg-white/70"
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-espresso px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white">
                    {tier.badge}
                  </span>
                  <h3 className="font-display text-sm font-extrabold text-espresso">
                    {tier.title}
                  </h3>
                  <span className="text-[11px] font-bold text-muted-foreground tabular-nums">
                    ({tier.requiredOrders} {tier.requiredOrders === 1 ? "order" : "orders"})
                  </span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{tier.rewardLabel}</p>
                {tier.claimRecord?.couponCode && (
                  <p className="mt-1 font-mono text-[11px] font-bold text-primary">
                    Voucher: {tier.claimRecord.couponCode}
                  </p>
                )}
              </div>

              <div className="shrink-0">
                {tier.claimed ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1.5 text-xs font-extrabold text-emerald-700">
                    <CheckCircle2 className="size-3.5" /> Claimed
                  </span>
                ) : tier.unlocked ? (
                  <button
                    type="button"
                    disabled={claimingId === tier.id}
                    onClick={() => void handleClaim(tier.id)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-extrabold text-white shadow-sm transition hover:bg-primary/90 disabled:opacity-60"
                  >
                    {claimingId === tier.id ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      "Claim Reward"
                    )}
                  </button>
                ) : (
                  <span className="text-[11px] font-bold text-muted-foreground tabular-nums">
                    {Math.max(0, tier.requiredOrders - milestoneProgress.orderedReferralsCount)} more
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Top Referrers Leaderboard */}
      {leaderboardEnabled && (
        <section className="ios-glass-card rounded-3xl p-6">
          <div className="flex items-center gap-2.5">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-600">
              <Trophy className="size-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold text-espresso">
                Top Referrers
              </h2>
              <p className="text-xs text-muted-foreground">
                Live partner rankings (first names only).
              </p>
            </div>
          </div>

          {leaderboard.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-espresso/15 bg-white/50 p-6 text-center text-xs text-muted-foreground">
              No referral rankings yet. Be the first to share your code and claim #1!
            </div>
          ) : (
            <div className="mt-5 space-y-2.5">
              {leaderboard.map((entry) => {
                const RankIcon = entry.rank === 1 ? Crown : entry.rank === 2 ? Medal : Award;
                return (
                  <div
                    key={`${entry.rank}-${entry.maskedCode}`}
                    className={`flex items-center justify-between gap-3 rounded-2xl border px-3.5 py-3 text-xs ${
                      entry.isCurrentUser
                        ? "border-primary/40 bg-violet-50/90"
                        : "border-border bg-white/80"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`grid size-7 shrink-0 place-items-center rounded-full font-extrabold tabular-nums ${
                          entry.rank === 1
                            ? "bg-amber-400 text-amber-950"
                            : entry.rank === 2
                              ? "bg-slate-200 text-slate-800"
                              : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {entry.rank <= 3 ? <RankIcon className="size-3.5" /> : entry.rank}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-extrabold text-espresso">
                          {entry.firstName}
                          {entry.isCurrentUser ? " (You)" : ""}
                        </p>
                        <p className="font-mono text-[10px] text-muted-foreground">
                          {entry.maskedCode} · {entry.tierBadge}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 text-right tabular-nums">
                      <p className="font-extrabold text-primary">{entry.totalOrders} orders</p>
                      <p className="text-[10px] text-muted-foreground">{entry.totalSignups} signups</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
