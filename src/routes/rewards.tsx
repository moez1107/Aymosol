import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import {
  ArrowRight,
  CalendarCheck,
  Check,
  Copy,
  Flame,
  Gift,
  Loader2,
  LogOut,
  MessageCircle,
  Package,
  Share2,
  Sparkles,
  Tag,
  Users,
} from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site";
import { SpinWheel } from "@/components/rewards/SpinWheel";
import { ScratchCard } from "@/components/rewards/ScratchCard";
import { MysteryGiftBox } from "@/components/rewards/MysteryGiftBox";
import { MilestonesAndLeaderboard } from "@/components/rewards/MilestonesAndLeaderboard";
import { useMemberRewards } from "@/lib/use-member-rewards";
import type { GiftBoxRecord, MemberSpinRecord } from "@/lib/rewards-helpers";

export const Route = createFileRoute("/rewards")({
  head: () => ({
    meta: [
      { title: "Rewards, Spin Wheel & Referral Hub — AYMO Digital" },
      {
        name: "description",
        content:
          "Track your referrals, spin the wheel for discounts, scratch bonus cards, and claim active service offers.",
      },
    ],
  }),
  component: RewardsHubPage,
});

function RewardsHubPage() {
  const {
    user,
    authReady,
    publicConfig,
    dashboard,
    loadingDashboard,
    storedRefCode,
    refreshDashboard,
    getAuthToken,
    signOut,
  } = useMemberRewards();

  const [lastWonPrize, setLastWonPrize] = useState<MemberSpinRecord | null>(null);
  const [pendingWonPrize, setPendingWonPrize] = useState<MemberSpinRecord | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [checkingIn, setCheckingIn] = useState(false);

  async function copyValue(val: string, key: string, msg: string) {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
      toast.success(msg);
    } catch {
      toast.error("Please select and copy manually.");
    }
  }

  async function handleRequestSpin(): Promise<{ ok: boolean; prizeIndex?: number; error?: string }> {
    const token = await getAuthToken();
    if (!token || !user) return { ok: false, error: "Please sign in first." };
    const resp = await fetch("/api/rewards/member", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action: "spin", name: user.name }),
    });
    const json = (await resp.json().catch(() => ({}))) as {
      ok?: boolean;
      prizeIndex?: number;
      prize?: MemberSpinRecord;
      error?: string;
    };
    if (!resp.ok || !json.ok || typeof json.prizeIndex !== "number") {
      toast.error(json.error || "Could not spin the wheel right now.");
      return { ok: false, ...(json.error ? { error: json.error } : {}) };
    }
    if (json.prize) setPendingWonPrize(json.prize);
    return { ok: true, prizeIndex: json.prizeIndex };
  }

  async function handleSpinComplete() {
    if (pendingWonPrize) {
      setLastWonPrize(pendingWonPrize);
      setPendingWonPrize(null);
      toast.success(`Congratulations! You won ${pendingWonPrize.prizeLabel}`);
    }
    await refreshDashboard();
  }

  async function handleScratchComplete() {
    const token = await getAuthToken();
    if (!token || !user) return { ok: false, error: "Please sign in first." };
    const resp = await fetch("/api/rewards/member", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action: "scratch", name: user.name }),
    });
    const json = (await resp.json().catch(() => ({}))) as {
      ok?: boolean;
      scratch?: { label: string; couponCode: string; discountPct: number };
      error?: string;
    };
    if (json.ok) {
      void refreshDashboard();
    }
    return {
      ok: Boolean(json.ok),
      ...(json.scratch ? { scratch: json.scratch } : {}),
      ...(json.error ? { error: json.error } : {}),
    };
  }

  async function handleDailyCheckIn() {
    const token = await getAuthToken();
    if (!token || !user) return;
    setCheckingIn(true);
    try {
      const resp = await fetch("/api/rewards/member", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ action: "daily_checkin", name: user.name }),
      });
      const json = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        bonusUnlocked?: boolean;
      };
      if (json.ok) {
        if (json.bonusUnlocked) toast.success(json.message);
        else toast.info(json.message || "Checked in!");
        await refreshDashboard();
      }
    } finally {
      setCheckingIn(false);
    }
  }

  async function handleOpenGiftBox(boxIndex: number): Promise<{
    ok: boolean;
    error?: string;
    giftBox?: GiftBoxRecord;
  }> {
    const token = await getAuthToken();
    if (!token || !user) return { ok: false, error: "Please sign in first." };
    const resp = await fetch("/api/rewards/member", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action: "open_gift_box", name: user.name, boxIndex }),
    });
    const json = (await resp.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      giftBox?: GiftBoxRecord;
    };
    if (json.ok) {
      await refreshDashboard();
    }
    return {
      ok: Boolean(json.ok),
      ...(json.giftBox ? { giftBox: json.giftBox } : {}),
      ...(json.error ? { error: json.error } : {}),
    };
  }

  async function handleClaimMilestone(tierId: string): Promise<{ ok: boolean; error?: string }> {
    const token = await getAuthToken();
    if (!token || !user) return { ok: false, error: "Please sign in first." };
    const resp = await fetch("/api/rewards/member", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action: "claim_milestone", name: user.name, tierId }),
    });
    const json = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
    if (json.ok) {
      await refreshDashboard();
    }
    return {
      ok: Boolean(json.ok),
      ...(json.error ? { error: json.error } : {}),
    };
  }

  const shareOnWhatsApp = () => {
    if (!dashboard) return;
    const msg = `Join AYMO Digital using my referral code ${dashboard.member.referralCode} to unlock ${dashboard.publicConfig.defaultReferralDiscountPct}% OFF your first service + Spin-the-Wheel rewards: ${dashboard.referralLink}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  };

  return (
    <main className="min-h-screen overflow-x-clip bg-transparent text-foreground">
      <SiteHeader />

      <section className="mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 lg:px-8 lg:pt-12">
        {!authReady ? (
          <div className="grid min-h-[360px] place-items-center">
            <Loader2 className="size-7 animate-spin text-primary" />
          </div>
        ) : !user ? (
          <div className="mx-auto max-w-2xl rounded-3xl bg-[#1e1b4b] p-8 text-center text-white shadow-2xl sm:p-12">
            <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-white/10 text-violet-200">
              <Gift className="size-7" />
            </div>
            <h1 className="mt-5 font-display text-3xl font-extrabold sm:text-4xl">
              Unlock Your Rewards &amp; Referral Hub
            </h1>
            <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-indigo-100/90 sm:text-base">
              {storedRefCode
                ? `Your referral code ${storedRefCode} is ready! Sign in or create a free account to claim your discount and spin the reward wheel.`
                : publicConfig?.promoSubtext ||
                  "Create a free account to spin the wheel for discounts, scratch bonus vouchers, share your referral code, and track every order reward live."}
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                to="/login"
                {...(storedRefCode ? { search: { ref: storedRefCode } as Record<string, string> } : {})}
                className="inline-flex h-12 items-center gap-2 rounded-full bg-[#7C3AED] px-7 text-sm font-extrabold text-white shadow-lg transition hover:brightness-110"
              >
                Sign In / Create Account
                <ArrowRight className="size-4" />
              </Link>
              <Link
                to="/services"
                className="inline-flex h-12 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-6 text-sm font-bold text-white hover:bg-white/20"
              >
                Browse Services
              </Link>
            </div>
          </div>
        ) : loadingDashboard && !dashboard ? (
          <div className="grid min-h-[360px] place-items-center">
            <Loader2 className="size-7 animate-spin text-primary" />
          </div>
        ) : dashboard ? (
          <div className="space-y-8">
            {/* Header Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="text-xs font-bold text-primary">Member Rewards &amp; Partner Hub</p>
                <h1 className="mt-1 font-display text-3xl font-extrabold tracking-tight text-espresso sm:text-4xl">
                  Welcome, {dashboard.member.name}
                </h1>
                {dashboard.member.referredByCode && (
                  <p className="mt-1 text-xs font-semibold text-emerald-700">
                    Referred by {dashboard.member.referredByName || "a Partner"} (Code:{" "}
                    <span className="font-mono font-bold">{dashboard.member.referredByCode}</span>) —{" "}
                    {dashboard.activeDiscount.bestDiscountPct}% discount active on services!
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to="/services"
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-espresso px-5 text-xs font-extrabold text-white hover:bg-cocoa"
                >
                  Use Discount on Services
                  <ArrowRight className="size-3.5" />
                </Link>
                <button
                  type="button"
                  onClick={() => void signOut()}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-espresso/15 bg-white/80 px-4 text-xs font-bold text-espresso hover:border-rose-300 hover:text-rose-600"
                >
                  <LogOut className="size-3.5" />
                  Sign Out
                </button>
              </div>
            </div>

            {/* Active Perks KPI Strip */}
            <div className="grid grid-cols-2 gap-3.5 sm:gap-4 lg:grid-cols-4">
              <div className="ios-glass-card rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                  <span>Active Discount</span>
                  <Tag className="size-4 text-emerald-600" />
                </div>
                <div className="mt-2 font-display text-3xl font-black text-emerald-600 tabular-nums">
                  {dashboard.activeDiscount.bestDiscountPct}% OFF
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-muted-foreground">
                  {dashboard.activeDiscount.bestCouponCode
                    ? `Code: ${dashboard.activeDiscount.bestCouponCode}`
                    : "Shown on every service page"}
                </div>
              </div>

              <div className="ios-glass-card rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                  <span>My Referral Signups</span>
                  <Users className="size-4 text-primary" />
                </div>
                <div className="mt-2 font-display text-3xl font-black text-espresso tabular-nums">
                  {dashboard.stats.totalReferrals}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-muted-foreground">
                  {dashboard.stats.serviceOrdersFromReferrals} placed orders
                </div>
              </div>

              <div className="ios-glass-card rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                  <span>Spins Left</span>
                  <Gift className="size-4 text-primary" />
                </div>
                <div className="mt-2 font-display text-3xl font-black text-primary tabular-nums">
                  {dashboard.publicConfig.enabled ? dashboard.spinsRemaining : "OFF"}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-muted-foreground">
                  {dashboard.publicConfig.enabled ? "Ready to spin below" : "Paused by admin"}
                </div>
              </div>

              <div className="ios-glass-card rounded-2xl p-5">
                <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
                  <span>Daily Streak</span>
                  <Flame className="size-4 text-amber-500" />
                </div>
                <div className="mt-2 font-display text-3xl font-black text-espresso tabular-nums">
                  {dashboard.member.streakDays} Days
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-muted-foreground">
                  Every 3 days = +1 Bonus Spin
                </div>
              </div>
            </div>

            {/* Interactive Arcade Grid: Spin Wheel + Scratch + Streak */}
            <div className="grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
              {/* Spin the Wheel Card */}
              <div className="ios-glass-panel rounded-3xl p-6 sm:p-8">
                <div className="mb-6 text-center">
                  <p className="text-xs font-bold text-primary">Interactive Reward Wheel</p>
                  <h2 className="mt-1 font-display text-2xl font-extrabold text-espresso sm:text-3xl">
                    Spin to Win Instant Discounts &amp; Perks
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
                    {dashboard.publicConfig.enabled
                      ? dashboard.spinsRemaining > 0
                        ? `You have ${dashboard.spinsRemaining} spin${dashboard.spinsRemaining === 1 ? "" : "s"} available right now!`
                        : "You've used your spins for this cycle — check in daily to earn bonus spins!"
                      : "The Spin Wheel is temporarily paused. Check back soon for the next campaign!"}
                  </p>
                </div>

                {dashboard.publicConfig.enabled ? (
                  <SpinWheel
                    slices={dashboard.publicConfig.prizes}
                    disabled={dashboard.spinsRemaining <= 0}
                    buttonLabel={dashboard.spinsRemaining > 0 ? "SPIN NOW" : "NO SPINS"}
                    onRequestSpin={handleRequestSpin}
                    onSpinComplete={() => void handleSpinComplete()}
                  />
                ) : (
                  <div className="grid min-h-[260px] place-items-center rounded-2xl border border-dashed border-espresso/20 bg-white/50 p-6 text-center">
                    <div>
                      <Gift className="mx-auto size-10 text-muted-foreground/50" />
                      <p className="mt-3 text-sm font-bold text-espresso">Spin Wheel Paused</p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        You can still share your referral link and enjoy your active discount!
                      </p>
                    </div>
                  </div>
                )}

                {lastWonPrize && (
                  <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-center">
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700">
                      <Sparkles className="size-4" />
                      You Won: {lastWonPrize.prizeLabel}
                    </div>
                    {lastWonPrize.couponCode && (
                      <div className="mt-2 flex items-center justify-center gap-2">
                        <span className="rounded-xl bg-white px-4 py-1.5 font-mono text-sm font-black text-espresso shadow-xs">
                          {lastWonPrize.couponCode}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            void copyValue(lastWonPrize.couponCode, "won-code", "Prize code copied!")
                          }
                          className="grid size-9 place-items-center rounded-xl bg-emerald-700 text-white"
                          aria-label="Copy prize code"
                        >
                          {copiedKey === "won-code" ? (
                            <Check className="size-4" />
                          ) : (
                            <Copy className="size-4" />
                          )}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Right Interactive Stack: Scratch Card + Daily Streak + Referral Share */}
              <div className="space-y-5">
                {dashboard.publicConfig.showScratchCard && (
                  <ScratchCard
                    alreadyScratched={dashboard.scratchedToday}
                    existingReward={dashboard.scratches[0] ?? null}
                    onScratchComplete={handleScratchComplete}
                  />
                )}

                {dashboard.publicConfig.showStreakBonus && (
                  <div className="ios-glass-card rounded-3xl p-5 sm:p-6">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-600">
                          <CalendarCheck className="size-4.5" />
                        </div>
                        <div>
                          <h3 className="font-display text-base font-extrabold text-espresso">
                            Daily Check-In Streak
                          </h3>
                          <p className="text-xs text-muted-foreground">
                            Check in 3 days in a row to unlock +1 bonus spin!
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={dashboard.checkedInToday || checkingIn}
                        onClick={() => void handleDailyCheckIn()}
                        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full bg-espresso px-4 text-xs font-extrabold text-white transition hover:bg-cocoa disabled:bg-emerald-600"
                      >
                        {checkingIn ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : dashboard.checkedInToday ? (
                          <>
                            <Check className="size-3.5" /> Done
                          </>
                        ) : (
                          "Check In"
                        )}
                      </button>
                    </div>
                    <div className="mt-4 grid grid-cols-7 gap-1.5">
                      {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                        const completed = dashboard.member.streakDays % 7 >= day || (dashboard.member.streakDays > 0 && dashboard.member.streakDays % 7 === 0);
                        return (
                          <div
                            key={day}
                            className={`flex flex-col items-center rounded-xl border py-2 text-[10px] font-bold ${
                              completed
                                ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                                : "border-border bg-white/60 text-muted-foreground"
                            }`}
                          >
                            <span>D{day}</span>
                            <span className="mt-0.5">{day % 3 === 0 ? "🎁" : completed ? "✓" : "•"}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Share My Referral Code Card */}
                <div className="rounded-3xl bg-[#1e1b4b] p-5 text-white shadow-xl sm:p-6">
                  <div className="flex items-center gap-2 text-xs font-bold text-violet-200">
                    <Share2 className="size-4" />
                    Earn {dashboard.publicConfig.defaultReferrerRewardPct}% Partner Rewards
                  </div>
                  <h3 className="mt-1.5 font-display text-lg font-extrabold">
                    Your Personal Referral Code
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-indigo-200/85">
                    Share this link — your friend gets{" "}
                    <strong>{dashboard.publicConfig.defaultReferralDiscountPct}% OFF</strong> and you
                    see every signup &amp; service order live below.
                  </p>
                  <div className="mt-4 flex gap-2">
                    <input
                      type="text"
                      readOnly
                      value={dashboard.member.referralCode}
                      className="h-10 w-full rounded-xl border border-white/20 bg-white/10 px-3 font-mono text-sm font-black tracking-wider text-white outline-none"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        void copyValue(
                          dashboard.member.referralCode,
                          "my-code",
                          "Referral code copied!",
                        )
                      }
                      className="inline-flex h-10 shrink-0 items-center gap-1 rounded-xl bg-white px-3.5 text-xs font-extrabold text-espresso"
                    >
                      {copiedKey === "my-code" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                      Copy
                    </button>
                  </div>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        void copyValue(dashboard.referralLink, "my-link", "Referral link copied!")
                      }
                      className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 text-xs font-bold text-white hover:bg-white/20"
                    >
                      {copiedKey === "my-link" ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                      Copy Invite Link
                    </button>
                    <button
                      type="button"
                      onClick={shareOnWhatsApp}
                      className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-[#25D366] px-4 text-xs font-extrabold text-white hover:bg-[#1fb858]"
                    >
                      <MessageCircle className="size-3.5" />
                      WhatsApp
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Mystery Gift Box (3 boxes pick 1) */}
            {dashboard.publicConfig.giftBox.enabled && (
              <MysteryGiftBox
                headline={dashboard.publicConfig.giftBox.headline}
                ready={dashboard.giftBoxReady}
                nextBoxAt={dashboard.nextGiftBoxAt}
                latestBox={dashboard.giftBoxes[0] ?? null}
                onOpenBox={handleOpenGiftBox}
              />
            )}

            {/* Referral Milestone Progress Bar + Top Referrers Leaderboard */}
            <MilestonesAndLeaderboard
              milestoneProgress={dashboard.milestoneProgress}
              leaderboardEnabled={dashboard.publicConfig.leaderboard.enabled}
              leaderboard={dashboard.leaderboard}
              onClaimMilestone={handleClaimMilestone}
            />

            {/* Who Used My Referral Code Table */}
            <section className="ios-glass-panel rounded-3xl p-6">
              <h2 className="font-display text-xl font-extrabold text-espresso">
                People Who Used Your Referral Code
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Live breakdown of every user who signed up with your code, which service they
                ordered, and the discount they received.
              </p>

              {dashboard.referrals.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-espresso/15 bg-white/50 p-8 text-center">
                  <Users className="mx-auto size-8 text-muted-foreground/50" />
                  <p className="mt-2 text-sm font-bold text-espresso">No referrals yet</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Share your invite link on WhatsApp — signups and service orders appear here instantly.
                  </p>
                </div>
              ) : (
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full min-w-[640px] text-left text-xs">
                    <thead>
                      <tr className="border-b border-border text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                        <th className="py-3 pr-4">User</th>
                        <th className="py-3 pr-4">Code Used</th>
                        <th className="py-3 pr-4">Service Ordered</th>
                        <th className="py-3 pr-4">Discount Given</th>
                        <th className="py-3 pr-4">Your Reward</th>
                        <th className="py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {dashboard.referrals.map((r) => (
                        <tr key={r.id}>
                          <td className="py-3.5 pr-4">
                            <div className="font-bold text-espresso">{r.referredName}</div>
                            <div className="text-[11px] text-muted-foreground">
                              {new Date(r.createdAt).toLocaleDateString()}
                            </div>
                          </td>
                          <td className="py-3.5 pr-4 font-mono font-bold text-primary">{r.code}</td>
                          <td className="py-3.5 pr-4 font-semibold text-espresso">
                            {r.serviceTitle || "Signed up (not ordered yet)"}
                          </td>
                          <td className="py-3.5 pr-4 font-bold text-emerald-700 tabular-nums">
                            {r.discountPct}% OFF
                          </td>
                          <td className="py-3.5 pr-4 font-bold text-espresso tabular-nums">
                            {r.referrerRewardPct}% Partner
                          </td>
                          <td className="py-3.5">
                            <span
                              className={`text-xs font-bold ${
                                r.status === "reward_credited"
                                  ? "text-emerald-700"
                                  : r.status === "service_ordered"
                                    ? "text-primary"
                                    : "text-amber-700"
                              }`}
                            >
                              {r.status === "reward_credited"
                                ? "Reward Credited"
                                : r.status === "service_ordered"
                                  ? "Service Ordered"
                                  : "Signed Up"}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* My Orders & Won Coupons */}
            <div className="grid gap-6 lg:grid-cols-2">
              <section className="ios-glass-card rounded-3xl p-6">
                <div className="flex items-center gap-2">
                  <Package className="size-4.5 text-primary" />
                  <h2 className="font-display text-lg font-extrabold text-espresso">
                    My Service Orders &amp; Savings
                  </h2>
                </div>
                {dashboard.orders.length === 0 ? (
                  <p className="mt-4 text-xs text-muted-foreground">
                    No discounted service orders yet. Visit any service page to see your active{" "}
                    <strong>{dashboard.activeDiscount.bestDiscountPct}% discount</strong> applied.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {dashboard.orders.map((o) => (
                      <div key={o.id} className="rounded-2xl border border-border bg-white/80 p-4 text-xs">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-extrabold text-espresso">{o.serviceTitle}</span>
                          <span className="font-bold text-emerald-700">{o.discountPct}% OFF</span>
                        </div>
                        <div className="mt-1 text-muted-foreground">
                          Order ID: <span className="font-mono">{o.id}</span>
                          {o.referralCodeUsed && ` · Ref: ${o.referralCodeUsed}`}
                          {o.couponCodeUsed && ` · Coupon: ${o.couponCodeUsed}`}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="ios-glass-card rounded-3xl p-6">
                <div className="flex items-center gap-2">
                  <Gift className="size-4.5 text-primary" />
                  <h2 className="font-display text-lg font-extrabold text-espresso">
                    My Spin Wheel Prizes
                  </h2>
                </div>
                {dashboard.spins.length === 0 ? (
                  <p className="mt-4 text-xs text-muted-foreground">
                    Spin the wheel above to win instant discount vouchers or free audits!
                  </p>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {dashboard.spins.map((sp) => (
                      <div
                        key={sp.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-border bg-white/80 px-4 py-3 text-xs"
                      >
                        <div>
                          <div className="font-extrabold text-espresso">{sp.prizeLabel}</div>
                          <div className="text-[11px] text-muted-foreground">
                            {new Date(sp.createdAt).toLocaleDateString()}
                          </div>
                        </div>
                        {sp.couponCode && (
                          <button
                            type="button"
                            onClick={() =>
                              void copyValue(sp.couponCode, sp.id, "Voucher code copied!")
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-primary/10 px-3 py-1.5 font-mono text-[11px] font-bold text-primary"
                          >
                            {copiedKey === sp.id ? (
                              <Check className="size-3" />
                            ) : (
                              <Copy className="size-3" />
                            )}
                            {sp.couponCode}
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </div>
        ) : null}
      </section>

      <SiteFooter />
    </main>
  );
}
