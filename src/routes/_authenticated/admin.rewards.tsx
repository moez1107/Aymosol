import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Award,
  CheckCircle2,
  ExternalLink,
  Flame,
  Gift,
  Loader2,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Users,
} from "lucide-react";
import { adminAuthedFetch } from "@/lib/admin-auth-fetch";
import { confirmAction } from "@/components/ui/confirm-dialog";
import { SpinWheel } from "@/components/rewards/SpinWheel";
import {
  DEFAULT_REWARDS_CONFIG,
  REWARD_TYPE_LABELS,
  type MemberProfileRecord,
  type MemberSpinRecord,
  type MilestoneTier,
  type ReferralConversionRecord,
  type RewardType,
  type RewardsConfig,
  type ServiceOrderRecord,
  type WheelPrize,
} from "@/lib/rewards-helpers";

export const Route = createFileRoute("/_authenticated/admin/rewards")({
  head: () => ({
    meta: [
      { title: "Rewards, Spin Wheel & Referrals — AYMO DIGITAL Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminRewardsPage,
});

interface AdminRewardsOverviewPayload {
  ok: boolean;
  error?: string;
  config: RewardsConfig;
  members: MemberProfileRecord[];
  spins: MemberSpinRecord[];
  conversions: ReferralConversionRecord[];
  orders: ServiceOrderRecord[];
  stats: {
    totalMembers: number;
    totalSpins: number;
    targetedPending: number;
    referralSignups: number;
    referralOrders: number;
    creditedRewards: number;
  };
}

const SLICE_PALETTE = [
  "#4F46E5",
  "#7C3AED",
  "#0EA5E9",
  "#1E1B4B",
  "#059669",
  "#D97706",
  "#DC2626",
  "#DB2777",
];

function AdminRewardsPage() {
  const [tab, setTab] = useState<"wheel" | "popups" | "targeting" | "referrals" | "members">("wheel");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  const [config, setConfig] = useState<RewardsConfig>(DEFAULT_REWARDS_CONFIG);
  const [members, setMembers] = useState<MemberProfileRecord[]>([]);
  const [spins, setSpins] = useState<MemberSpinRecord[]>([]);
  const [conversions, setConversions] = useState<ReferralConversionRecord[]>([]);
  const [orders, setOrders] = useState<ServiceOrderRecord[]>([]);
  const [stats, setStats] = useState({
    totalMembers: 0,
    totalSpins: 0,
    targetedPending: 0,
    referralSignups: 0,
    referralOrders: 0,
    creditedRewards: 0,
  });

  // Targeting form state
  const [targetEmail, setTargetEmail] = useState("");
  const [targetPrizeId, setTargetPrizeId] = useState(DEFAULT_REWARDS_CONFIG.prizes[0]?.id ?? "");
  const [targetNote, setTargetNote] = useState("");
  const [addingTarget, setAddingTarget] = useState(false);

  // Bonus spin form state
  const [bonusEmail, setBonusEmail] = useState("");
  const [bonusCount, setBonusCount] = useState(1);
  const [grantingSpin, setGrantingSpin] = useState(false);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminAuthedFetch("/api/admin/rewards");
      const json = (await res.json()) as AdminRewardsOverviewPayload;
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Failed to load rewards configuration.");
        return;
      }
      setConfig(json.config);
      setMembers(json.members || []);
      setSpins(json.spins || []);
      setConversions(json.conversions || []);
      setOrders(json.orders || []);
      setStats(json.stats);
      setTargetPrizeId((prev) =>
        json.config.prizes.some((p) => p.id === prev)
          ? prev
          : json.config.prizes[0]?.id ?? "",
      );
      setDirty(false);
    } catch {
      toast.error("Network error while loading rewards module.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  function updateField<K extends keyof RewardsConfig>(key: K, value: RewardsConfig[K]) {
    setConfig((prev) => ({ ...prev, [key]: value }));
    setDirty(true);
  }

  function updatePrize(id: string, patch: Partial<WheelPrize>) {
    setConfig((prev) => ({
      ...prev,
      prizes: prev.prizes.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
    setDirty(true);
  }

  function addPrize() {
    if (config.prizes.length >= 12) {
      toast.error("Maximum 12 wheel prizes allowed.");
      return;
    }
    const nextColor = SLICE_PALETTE[config.prizes.length % SLICE_PALETTE.length] ?? "#7C3AED";
    const newPrize: WheelPrize = {
      id: `pz-${Date.now().toString(36)}`,
      label: "New Bonus Reward",
      shortLabel: "BONUS",
      colorHex: nextColor,
      weight: 10,
      rewardType: "discount_pct",
      value: 10,
      couponPrefix: "BONUS",
      active: true,
      description: "Special limited-time reward from AYMO Digital.",
    };
    setConfig((prev) => ({ ...prev, prizes: [...prev.prizes, newPrize] }));
    setDirty(true);
  }

  function deletePrize(id: string) {
    if (config.prizes.length <= 2) {
      toast.error("At least 2 prizes are required for the spin wheel.");
      return;
    }
    setConfig((prev) => ({ ...prev, prizes: prev.prizes.filter((p) => p.id !== id) }));
    setDirty(true);
  }

  async function saveConfig() {
    setSaving(true);
    try {
      const res = await adminAuthedFetch("/api/admin/rewards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "save_config",
          config: {
            enabled: config.enabled,
            showFloatingButton: config.showFloatingButton,
            showScratchCard: config.showScratchCard,
            showStreakBonus: config.showStreakBonus,
            maxSpinsPerUser: Math.max(1, Math.min(20, Number(config.maxSpinsPerUser || 1))),
            cooldownHours: Math.max(0, Math.min(720, Number(config.cooldownHours || 24))),
            promoHeadline: config.promoHeadline.trim(),
            promoSubtext: config.promoSubtext.trim(),
            defaultReferralDiscountPct: Math.max(
              0,
              Math.min(50, Number(config.defaultReferralDiscountPct || 0)),
            ),
            defaultReferrerRewardPct: Math.max(
              0,
              Math.min(50, Number(config.defaultReferrerRewardPct || 0)),
            ),
            prizes: config.prizes,
            exitIntent: config.exitIntent,
            referralModal: config.referralModal,
            flashOffer: config.flashOffer,
            socialProof: config.socialProof,
            giftBox: config.giftBox,
            leaderboard: config.leaderboard,
            milestones: config.milestones,
          },
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Could not save wheel configuration.");
        return;
      }
      setDirty(false);
      toast.success("Rewards & Spin Wheel settings saved live!");
      void loadOverview();
    } catch {
      toast.error("Failed to save settings.");
    } finally {
      setSaving(false);
    }
  }

  async function handleResetDefaults() {
    const confirmed = await confirmAction({
      title: "Reset rewards to defaults?",
      description:
        "This restores the default 6 AYMO prizes, promo headline, and toggles. Member history and referrals remain safe.",
      confirmLabel: "Reset Defaults",
      destructive: true,
    });
    if (!confirmed) return;
    setSaving(true);
    try {
      const res = await adminAuthedFetch("/api/admin/rewards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "reset_defaults" }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Could not reset defaults.");
        return;
      }
      toast.success("Default wheel prizes restored.");
      void loadOverview();
    } finally {
      setSaving(false);
    }
  }

  async function handleAddTarget(e: React.FormEvent) {
    e.preventDefault();
    if (!targetEmail.trim() || !targetPrizeId) return;
    setAddingTarget(true);
    try {
      const res = await adminAuthedFetch("/api/admin/rewards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "add_target_assignment",
          targetEmail: targetEmail.trim().toLowerCase(),
          prizeId: targetPrizeId,
          note: targetNote.trim() || undefined,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Failed to assign guaranteed reward.");
        return;
      }
      setTargetEmail("");
      setTargetNote("");
      toast.success("Targeted user reward saved! They will win it on their next spin.");
      void loadOverview();
    } finally {
      setAddingTarget(false);
    }
  }

  async function handleRemoveTarget(assignmentId: string) {
    const confirmed = await confirmAction({
      title: "Remove targeted assignment?",
      description: "This user will return to normal weighted random spins.",
      confirmLabel: "Remove",
      destructive: true,
    });
    if (!confirmed) return;
    const res = await adminAuthedFetch("/api/admin/rewards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "remove_target_assignment", assignmentId }),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !json.ok) {
      toast.error(json.error || "Could not remove assignment.");
      return;
    }
    toast.success("Assignment removed.");
    void loadOverview();
  }

  async function handleGrantBonusSpin(e: React.FormEvent) {
    e.preventDefault();
    if (!bonusEmail.trim()) return;
    setGrantingSpin(true);
    try {
      const res = await adminAuthedFetch("/api/admin/rewards", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "grant_bonus_spin",
          targetEmail: bonusEmail.trim().toLowerCase(),
          count: Math.max(1, Math.min(10, Number(bonusCount || 1))),
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        toast.error(json.error || "User has not signed up yet.");
        return;
      }
      setBonusEmail("");
      setBonusCount(1);
      toast.success(`Granted +${bonusCount} bonus spin(s)!`);
      void loadOverview();
    } finally {
      setGrantingSpin(false);
    }
  }

  async function handleConversionStatus(
    conversionId: string,
    status: "signed_up" | "service_ordered" | "reward_credited",
  ) {
    const res = await adminAuthedFetch("/api/admin/rewards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "mark_conversion_status", conversionId, status }),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !json.ok) {
      toast.error(json.error || "Could not update conversion status.");
      return;
    }
    toast.success("Referral status updated.");
    void loadOverview();
  }

  const activePreviewSlices = config.prizes.filter((p) => p.active);

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-8">
        <Loader2 className="size-7 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 sm:p-6">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary">
            Growth &amp; Gamification Engine
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-espresso">
            Spin Wheel, Rewards &amp; Referrals
          </h1>
          <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
            Toggle the wheel ON/OFF, edit prizes, guarantee specific rewards for chosen users, and track every referral order.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            to="/rewards"
            target="_blank"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-background px-4 text-xs font-bold text-foreground transition hover:border-primary/40 hover:text-primary"
          >
            Open /rewards <ExternalLink className="size-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleResetDefaults}
            disabled={saving}
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border bg-background px-4 text-xs font-bold text-foreground transition hover:bg-muted disabled:opacity-50"
          >
            <RotateCcw className="size-3.5" /> Reset
          </button>
          <button
            type="button"
            onClick={saveConfig}
            disabled={saving}
            className="inline-flex h-10 items-center gap-1.5 rounded-full bg-espresso px-5 text-xs font-extrabold text-white shadow-sm transition hover:bg-cocoa disabled:opacity-60"
          >
            {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
            {dirty ? "Save Changes *" : "Save Settings"}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        {[
          { label: "Wheel Status", val: config.enabled ? "LIVE" : "PAUSED", accent: config.enabled ? "text-emerald-600" : "text-rose-600" },
          { label: "Members", val: stats.totalMembers, accent: "text-espresso" },
          { label: "Total Spins", val: stats.totalSpins, accent: "text-primary" },
          { label: "Targeted Pending", val: stats.targetedPending, accent: "text-amber-600" },
          { label: "Referral Orders", val: stats.referralOrders, accent: "text-indigo-700" },
          { label: "Rewards Credited", val: stats.creditedRewards, accent: "text-emerald-700" },
        ].map((kpi) => (
          <div key={kpi.label} className="rounded-xl border border-border bg-card p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              {kpi.label}
            </p>
            <p className={`mt-1 font-display text-xl font-extrabold tabular-nums ${kpi.accent}`}>
              {kpi.val}
            </p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {[
          { id: "wheel" as const, label: "Spin Wheel & Prizes", icon: Sparkles },
          { id: "popups" as const, label: "Popups, Flash & Extras", icon: Flame },
          { id: "targeting" as const, label: "Target Specific Users", icon: Target },
          { id: "referrals" as const, label: "Referral Orders Ledger", icon: TrendingUp },
          { id: "members" as const, label: "Members & Spin History", icon: Users },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-extrabold transition sm:text-sm ${
                active
                  ? "bg-espresso text-white shadow-sm"
                  : "border border-border bg-card text-foreground hover:border-primary/40 hover:text-primary"
              }`}
            >
              <Icon className="size-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SPIN WHEEL & PRIZES */}
      {tab === "wheel" && (
        <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
          <div className="space-y-6">
            {/* Master Toggles & Promo Settings */}
            <div className="rounded-2xl border border-border bg-card p-5 space-y-5">
              <h2 className="font-display text-lg font-extrabold text-espresso">
                Master Switches &amp; Promotion Copy
              </h2>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  { key: "enabled" as const, label: "Spin Wheel Enabled", desc: "Turn the wheel ON or pause it everywhere." },
                  { key: "showFloatingButton" as const, label: "Floating Spin & Win Button", desc: "Show quick floating widget on public pages." },
                  { key: "showScratchCard" as const, label: "Daily Scratch Card", desc: "Enable instant foil scratch bonus card." },
                  { key: "showStreakBonus" as const, label: "Daily Check-In Streak", desc: "Reward +1 bonus spin every 3 consecutive days." },
                ].map((tog) => (
                  <label
                    key={tog.key}
                    className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border bg-background/60 p-3.5"
                  >
                    <div>
                      <p className="text-sm font-bold text-espresso">{tog.label}</p>
                      <p className="text-xs text-muted-foreground">{tog.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(config[tog.key])}
                      onChange={(e) => updateField(tog.key, e.target.checked)}
                      className="size-5 accent-[#7C3AED]"
                    />
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-espresso">Promo Headline (shown on /login)</label>
                  <input
                    type="text"
                    value={config.promoHeadline}
                    onChange={(e) => updateField("promoHeadline", e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-espresso">Promo Subtext</label>
                  <input
                    type="text"
                    value={config.promoSubtext}
                    onChange={(e) => updateField("promoSubtext", e.target.value)}
                    className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <label className="text-xs font-bold text-espresso">Buyer Discount %</label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={config.defaultReferralDiscountPct}
                    onChange={(e) => updateField("defaultReferralDiscountPct", Number(e.target.value))}
                    className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm tabular-nums outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-espresso">Referrer Reward %</label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    value={config.defaultReferrerRewardPct}
                    onChange={(e) => updateField("defaultReferrerRewardPct", Number(e.target.value))}
                    className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm tabular-nums outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-espresso">Free Spins / User</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={config.maxSpinsPerUser}
                    onChange={(e) => updateField("maxSpinsPerUser", Number(e.target.value))}
                    className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm tabular-nums outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-espresso">Cooldown (Hours)</label>
                  <input
                    type="number"
                    min="0"
                    max="720"
                    value={config.cooldownHours}
                    onChange={(e) => updateField("cooldownHours", Number(e.target.value))}
                    className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm tabular-nums outline-none focus:border-primary"
                  />
                </div>
              </div>
            </div>

            {/* Prizes CRUD */}
            <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-espresso">
                    Wheel Prizes ({config.prizes.length}/12)
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Higher weight increases random win probability. Click Save Settings when done.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addPrize}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary/90"
                >
                  <Plus className="size-3.5" /> Add Prize
                </button>
              </div>

              <div className="space-y-3">
                {config.prizes.map((prize) => (
                  <div
                    key={prize.id}
                    className="rounded-xl border border-border bg-background/60 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={prize.colorHex}
                          onChange={(e) => updatePrize(prize.id, { colorHex: e.target.value })}
                          aria-label="Slice color"
                          className="h-8 w-8 cursor-pointer rounded border border-border bg-transparent"
                        />
                        <span className="font-mono text-xs font-bold text-muted-foreground">
                          {prize.id}
                        </span>
                      </div>

                      <div className="flex items-center gap-3">
                        <label className="flex items-center gap-1.5 text-xs font-bold text-espresso">
                          <input
                            type="checkbox"
                            checked={prize.active}
                            onChange={(e) => updatePrize(prize.id, { active: e.target.checked })}
                            className="size-4 accent-[#7C3AED]"
                          />
                          Active
                        </label>
                        <button
                          type="button"
                          onClick={() => deletePrize(prize.id)}
                          aria-label={`Delete ${prize.label}`}
                          className="grid size-8 place-items-center rounded-lg border border-border text-rose-600 transition hover:bg-rose-50"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="sm:col-span-2">
                        <label className="text-[11px] font-bold text-muted-foreground">Full Label</label>
                        <input
                          type="text"
                          value={prize.label}
                          onChange={(e) => updatePrize(prize.id, { label: e.target.value })}
                          className="mt-0.5 h-9 w-full rounded-lg border border-border bg-card px-2.5 text-xs font-semibold outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground">Wheel Text</label>
                        <input
                          type="text"
                          maxLength={24}
                          value={prize.shortLabel}
                          onChange={(e) => updatePrize(prize.id, { shortLabel: e.target.value })}
                          className="mt-0.5 h-9 w-full rounded-lg border border-border bg-card px-2.5 text-xs font-bold uppercase outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground">Coupon Prefix</label>
                        <input
                          type="text"
                          maxLength={12}
                          value={prize.couponPrefix}
                          onChange={(e) =>
                            updatePrize(prize.id, { couponPrefix: e.target.value.toUpperCase() })
                          }
                          className="mt-0.5 h-9 w-full rounded-lg border border-border bg-card px-2.5 font-mono text-xs uppercase outline-none focus:border-primary"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground">Reward Type</label>
                        <select
                          value={prize.rewardType}
                          onChange={(e) =>
                            updatePrize(prize.id, { rewardType: e.target.value as RewardType })
                          }
                          className="mt-0.5 h-9 w-full rounded-lg border border-border bg-card px-2.5 text-xs font-semibold outline-none focus:border-primary"
                        >
                          {Object.entries(REWARD_TYPE_LABELS).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground">Value (% or Credit)</label>
                        <input
                          type="number"
                          min="0"
                          value={prize.value}
                          onChange={(e) => updatePrize(prize.id, { value: Number(e.target.value) })}
                          className="mt-0.5 h-9 w-full rounded-lg border border-border bg-card px-2.5 text-xs tabular-nums outline-none focus:border-primary"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-bold text-muted-foreground">Random Weight</label>
                        <input
                          type="number"
                          min="1"
                          value={prize.weight}
                          onChange={(e) => updatePrize(prize.id, { weight: Number(e.target.value) })}
                          className="mt-0.5 h-9 w-full rounded-lg border border-border bg-card px-2.5 text-xs tabular-nums outline-none focus:border-primary"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-muted-foreground">Description</label>
                      <input
                        type="text"
                        value={prize.description}
                        onChange={(e) => updatePrize(prize.id, { description: e.target.value })}
                        className="mt-0.5 h-9 w-full rounded-lg border border-border bg-card px-2.5 text-xs outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Live Wheel Preview */}
          <div className="h-fit rounded-2xl border border-border bg-card p-5 xl:sticky xl:top-6">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary">
              Live Preview
            </p>
            <h3 className="mt-0.5 font-display text-base font-extrabold text-espresso">
              {config.enabled ? "Wheel Active" : "Wheel Paused"}
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Showing {activePreviewSlices.length} active prize slices exactly as members see them.
            </p>
            <div className="mt-4 flex justify-center">
              <SpinWheel
                previewMode
                slices={
                  activePreviewSlices.length >= 2
                    ? activePreviewSlices
                    : DEFAULT_REWARDS_CONFIG.prizes
                }
                onRequestSpin={async () => ({ ok: false })}
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TARGET SPECIFIC USERS */}
      {tab === "targeting" && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-6">
            <form
              onSubmit={handleAddTarget}
              className="rounded-2xl border border-border bg-card p-5 space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
                  <Target className="size-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-extrabold text-espresso">
                    Guarantee Reward for a Specific User
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Enter any user&apos;s email and choose their exact prize. On their very next spin, the wheel lands on that exact reward (automatically unlocked even if they have 0 spins left).
                  </p>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-espresso">User Email Address</label>
                <input
                  type="email"
                  required
                  value={targetEmail}
                  onChange={(e) => setTargetEmail(e.target.value)}
                  placeholder="client@example.com"
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-espresso">Guaranteed Prize</label>
                <select
                  value={targetPrizeId}
                  onChange={(e) => setTargetPrizeId(e.target.value)}
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm font-semibold outline-none focus:border-primary"
                >
                  {config.prizes.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label} ({p.shortLabel}){!p.active ? " [Inactive]" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-bold text-espresso">Internal Note (Optional)</label>
                <input
                  type="text"
                  value={targetNote}
                  onChange={(e) => setTargetNote(e.target.value)}
                  placeholder="e.g. VIP restaurant lead gift"
                  className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
                />
              </div>

              <button
                type="submit"
                disabled={addingTarget}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-espresso text-xs font-extrabold text-white transition hover:bg-cocoa disabled:opacity-60 sm:text-sm"
              >
                {addingTarget ? <Loader2 className="size-4 animate-spin" /> : <Target className="size-4" />}
                Assign Guaranteed Prize
              </button>
            </form>

            {/* Grant Bonus Spins */}
            <form
              onSubmit={handleGrantBonusSpin}
              className="rounded-2xl border border-border bg-card p-5 space-y-4"
            >
              <div className="flex items-start gap-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-violet-100 text-primary">
                  <Gift className="size-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-extrabold text-espresso">
                    Grant Bonus Spins
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Give extra spin attempts to an already signed-up member.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_110px]">
                <input
                  type="email"
                  required
                  value={bonusEmail}
                  onChange={(e) => setBonusEmail(e.target.value)}
                  placeholder="member@example.com"
                  className="h-10 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
                />
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={bonusCount}
                  onChange={(e) => setBonusCount(Number(e.target.value))}
                  aria-label="Number of spins"
                  className="h-10 rounded-xl border border-border bg-background px-3 text-sm font-bold tabular-nums outline-none focus:border-primary"
                />
              </div>

              <button
                type="submit"
                disabled={grantingSpin}
                className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-full bg-primary text-xs font-extrabold text-white transition hover:bg-primary/90 disabled:opacity-60 sm:text-sm"
              >
                {grantingSpin ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                Send Bonus Spins
              </button>
            </form>
          </div>

          {/* Targeted Assignments List */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <h2 className="font-display text-lg font-extrabold text-espresso">
              Active &amp; Claimed Targeted Rewards ({config.targetedAssignments.length})
            </h2>

            {config.targetedAssignments.length === 0 ? (
              <p className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                No targeted user overrides yet. Add an email on the left to guarantee their next spin result.
              </p>
            ) : (
              <div className="space-y-3">
                {config.targetedAssignments.map((item) => {
                  const prize = config.prizes.find((p) => p.id === item.prizeId);
                  return (
                    <div
                      key={item.id}
                      className="flex items-start justify-between gap-3 rounded-xl border border-border bg-background/60 p-3.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate font-mono text-xs font-bold text-espresso">
                            {item.targetEmail}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-extrabold uppercase ${
                              item.claimed
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-amber-100 text-amber-800"
                            }`}
                          >
                            {item.claimed ? "Claimed" : "Pending"}
                          </span>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-primary">
                          Prize: {prize?.label || item.prizeId}
                        </p>
                        {item.note && (
                          <p className="mt-0.5 text-[11px] text-muted-foreground">{item.note}</p>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveTarget(item.id)}
                        aria-label="Remove target assignment"
                        className="grid size-8 shrink-0 place-items-center rounded-lg border border-border text-rose-600 transition hover:bg-rose-50"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 3: REFERRAL ORDERS LEDGER */}
      {tab === "referrals" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-display text-lg font-extrabold text-espresso">
              Referral Conversions &amp; Orders ({conversions.length})
            </h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Track who used whose referral code, which service they ordered, the discount given, and mark referrer rewards credited.
            </p>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    <th className="py-2.5 pr-3">Code</th>
                    <th className="py-2.5 pr-3">Referrer</th>
                    <th className="py-2.5 pr-3">Referred User</th>
                    <th className="py-2.5 pr-3">Service Ordered</th>
                    <th className="py-2.5 pr-3">Discount / Reward</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {conversions.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-muted-foreground">
                        No referral signups or orders recorded yet.
                      </td>
                    </tr>
                  ) : (
                    conversions.map((conv) => (
                      <tr key={conv.id}>
                        <td className="py-3 pr-3 font-mono font-extrabold text-primary">
                          {conv.code}
                        </td>
                        <td className="py-3 pr-3">
                          <div className="font-bold text-espresso">{conv.referrerName}</div>
                          <div className="text-[11px] text-muted-foreground">{conv.referrerEmail}</div>
                        </td>
                        <td className="py-3 pr-3">
                          <div className="font-bold text-espresso">{conv.referredName}</div>
                          <div className="text-[11px] text-muted-foreground">{conv.referredEmail}</div>
                        </td>
                        <td className="py-3 pr-3">
                          {conv.serviceTitle ? (
                            <span className="font-semibold text-espresso">{conv.serviceTitle}</span>
                          ) : (
                            <span className="text-muted-foreground">Signed up (no order yet)</span>
                          )}
                        </td>
                        <td className="py-3 pr-3 tabular-nums">
                          <span className="font-bold text-emerald-700">{conv.discountPct}% off</span>
                          <span className="text-muted-foreground"> / {conv.referrerRewardPct}% reward</span>
                        </td>
                        <td className="py-3">
                          <select
                            value={conv.status}
                            onChange={(e) =>
                              handleConversionStatus(
                                conv.id,
                                e.target.value as "signed_up" | "service_ordered" | "reward_credited",
                              )
                            }
                            aria-label={`Status for ${conv.referredEmail}`}
                            className="h-8 rounded-lg border border-border bg-background px-2 text-xs font-bold text-espresso outline-none focus:border-primary"
                          >
                            <option value="signed_up">Signed Up</option>
                            <option value="service_ordered">Service Ordered</option>
                            <option value="reward_credited">Reward Credited</option>
                          </select>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-display text-lg font-extrabold text-espresso">
              Direct &amp; Discounted Service Orders ({orders.length})
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    <th className="py-2.5 pr-3">Order ID</th>
                    <th className="py-2.5 pr-3">Member</th>
                    <th className="py-2.5 pr-3">Service</th>
                    <th className="py-2.5 pr-3">Code / Coupon</th>
                    <th className="py-2.5 pr-3">Discount</th>
                    <th className="py-2.5">Estimate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-muted-foreground">
                        No member service orders yet.
                      </td>
                    </tr>
                  ) : (
                    orders.map((ord) => (
                      <tr key={ord.id}>
                        <td className="py-3 pr-3 font-mono font-bold text-espresso">{ord.id}</td>
                        <td className="py-3 pr-3">
                          <div className="font-bold text-espresso">{ord.name}</div>
                          <div className="text-[11px] text-muted-foreground">{ord.email}</div>
                        </td>
                        <td className="py-3 pr-3 font-semibold">{ord.serviceTitle}</td>
                        <td className="py-3 pr-3 font-mono text-[11px]">
                          {ord.referralCodeUsed || ord.couponCodeUsed || "—"}
                        </td>
                        <td className="py-3 pr-3 font-bold tabular-nums text-emerald-700">
                          {ord.discountPct}%
                        </td>
                        <td className="py-3 font-bold tabular-nums">
                          {ord.originalAmount > 0
                            ? `${ord.currency} ${ord.finalAmount.toLocaleString()}`
                            : "Custom Quote"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: MEMBERS & SPIN HISTORY */}
      {tab === "members" && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-display text-lg font-extrabold text-espresso">
              Member Directory ({members.length})
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    <th className="py-2.5 pr-3">Member</th>
                    <th className="py-2.5 pr-3">Own Code</th>
                    <th className="py-2.5 pr-3">Referred By</th>
                    <th className="py-2.5 pr-3">Active Disc.</th>
                    <th className="py-2.5 pr-3">Streak</th>
                    <th className="py-2.5">Bonus Spins</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {members.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-muted-foreground">
                        No members registered yet.
                      </td>
                    </tr>
                  ) : (
                    members.map((m) => (
                      <tr key={m.userId}>
                        <td className="py-3 pr-3">
                          <div className="font-bold text-espresso">{m.name}</div>
                          <div className="text-[11px] text-muted-foreground">{m.email}</div>
                        </td>
                        <td className="py-3 pr-3 font-mono font-bold text-primary">
                          {m.referralCode}
                        </td>
                        <td className="py-3 pr-3 font-mono text-[11px]">
                          {m.referredByCode || "—"}
                        </td>
                        <td className="py-3 pr-3 font-bold tabular-nums text-emerald-700">
                          {m.referralDiscountPct}%
                        </td>
                        <td className="py-3 pr-3 tabular-nums">{m.streakDays}d</td>
                        <td className="py-3 font-bold tabular-nums">{m.bonusSpins}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-card p-5">
            <h2 className="font-display text-lg font-extrabold text-espresso">
              Spin Wheel History ({spins.length})
            </h2>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-border text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                    <th className="py-2.5 pr-3">User</th>
                    <th className="py-2.5 pr-3">Prize Won</th>
                    <th className="py-2.5 pr-3">Coupon</th>
                    <th className="py-2.5 pr-3">Source</th>
                    <th className="py-2.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {spins.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-muted-foreground">
                        No spins recorded yet.
                      </td>
                    </tr>
                  ) : (
                    spins.map((s) => (
                      <tr key={s.id}>
                        <td className="py-3 pr-3">
                          <div className="font-bold text-espresso">{s.name}</div>
                          <div className="text-[11px] text-muted-foreground">{s.email}</div>
                        </td>
                        <td className="py-3 pr-3 font-semibold text-espresso">{s.prizeLabel}</td>
                        <td className="py-3 pr-3 font-mono font-bold text-primary">
                          {s.couponCode || "—"}
                        </td>
                        <td className="py-3 pr-3">
                          {s.wasTargeted ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-amber-800">
                              <CheckCircle2 className="size-3" /> Targeted
                            </span>
                          ) : (
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                              Random
                            </span>
                          )}
                        </td>
                        <td className="py-3 text-[11px] text-muted-foreground tabular-nums">
                          {new Date(s.createdAt).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: POPUPS, FLASH OFFER, MYSTERY BOX, SOCIAL PROOF, MILESTONES & LEADERBOARD */}
      {tab === "popups" && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Exit-Intent Popup Controls */}
            <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-espresso">
                    Exit-Intent Save Popup
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Saves abandoning visitors directly into CRM leads.
                  </p>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-extrabold text-espresso">
                  <input
                    type="checkbox"
                    checked={config.exitIntent.enabled}
                    onChange={(e) =>
                      updateField("exitIntent", { ...config.exitIntent, enabled: e.target.checked })
                    }
                    className="size-5 accent-[#7C3AED]"
                  />
                  {config.exitIntent.enabled ? "ON" : "OFF"}
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-espresso">Badge Text</label>
                  <input
                    type="text"
                    value={config.exitIntent.offerBadge}
                    onChange={(e) =>
                      updateField("exitIntent", { ...config.exitIntent, offerBadge: e.target.value })
                    }
                    className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-espresso">CTA Button Label</label>
                  <input
                    type="text"
                    value={config.exitIntent.ctaLabel}
                    onChange={(e) =>
                      updateField("exitIntent", { ...config.exitIntent, ctaLabel: e.target.value })
                    }
                    className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-espresso">Headline</label>
                <input
                  type="text"
                  value={config.exitIntent.headline}
                  onChange={(e) =>
                    updateField("exitIntent", { ...config.exitIntent, headline: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="text-xs font-bold text-espresso">Subtext</label>
                <input
                  type="text"
                  value={config.exitIntent.subtext}
                  onChange={(e) =>
                    updateField("exitIntent", { ...config.exitIntent, subtext: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-espresso">Arm Delay (Seconds)</label>
                  <input
                    type="number"
                    min="0"
                    max="120"
                    value={config.exitIntent.triggerDelaySec}
                    onChange={(e) =>
                      updateField("exitIntent", {
                        ...config.exitIntent,
                        triggerDelaySec: Number(e.target.value),
                      })
                    }
                    className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs tabular-nums outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-espresso">Cooldown (Hours)</label>
                  <input
                    type="number"
                    min="1"
                    max="720"
                    value={config.exitIntent.cooldownHours}
                    onChange={(e) =>
                      updateField("exitIntent", {
                        ...config.exitIntent,
                        cooldownHours: Number(e.target.value),
                      })
                    }
                    className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs tabular-nums outline-none focus:border-primary"
                  />
                </div>
              </div>
            </div>

            {/* Referral Welcome Modal + Mystery Gift Box + Leaderboard */}
            <div className="space-y-6">
              <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-lg font-extrabold text-espresso">
                      Referral Welcome Modal
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Shows automatically when a visitor lands via ?ref=CODE.
                    </p>
                  </div>
                  <label className="flex cursor-pointer items-center gap-2 text-xs font-extrabold text-espresso">
                    <input
                      type="checkbox"
                      checked={config.referralModal.enabled}
                      onChange={(e) =>
                        updateField("referralModal", {
                          ...config.referralModal,
                          enabled: e.target.checked,
                        })
                      }
                      className="size-5 accent-[#7C3AED]"
                    />
                    {config.referralModal.enabled ? "ON" : "OFF"}
                  </label>
                </div>
                <input
                  type="text"
                  value={config.referralModal.headline}
                  onChange={(e) =>
                    updateField("referralModal", {
                      ...config.referralModal,
                      headline: e.target.value,
                    })
                  }
                  placeholder="Headline"
                  className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
                />
                <input
                  type="text"
                  value={config.referralModal.subtext}
                  onChange={(e) =>
                    updateField("referralModal", {
                      ...config.referralModal,
                      subtext: e.target.value,
                    })
                  }
                  placeholder="Subtext"
                  className="h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
                />
              </div>

              <div className="rounded-2xl border border-border bg-card p-5 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-extrabold text-espresso">
                      Mystery Gift Box &amp; Leaderboard
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Control the 3-box picker and Top Referrers ranking on /rewards.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-background/60 p-3 text-xs font-bold">
                    <span>Mystery Gift Box</span>
                    <input
                      type="checkbox"
                      checked={config.giftBox.enabled}
                      onChange={(e) =>
                        updateField("giftBox", { ...config.giftBox, enabled: e.target.checked })
                      }
                      className="size-4 accent-[#7C3AED]"
                    />
                  </label>
                  <label className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-background/60 p-3 text-xs font-bold">
                    <span>Top Referrers Board</span>
                    <input
                      type="checkbox"
                      checked={config.leaderboard.enabled}
                      onChange={(e) =>
                        updateField("leaderboard", {
                          ...config.leaderboard,
                          enabled: e.target.checked,
                        })
                      }
                      className="size-4 accent-[#7C3AED]"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-[11px] font-bold text-muted-foreground">
                      Box Cooldown (Hours)
                    </label>
                    <input
                      type="number"
                      min="1"
                      max="720"
                      value={config.giftBox.cooldownHours}
                      onChange={(e) =>
                        updateField("giftBox", {
                          ...config.giftBox,
                          cooldownHours: Number(e.target.value),
                        })
                      }
                      className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs tabular-nums outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-muted-foreground">
                      Leaderboard Top N
                    </label>
                    <input
                      type="number"
                      min="3"
                      max="20"
                      value={config.leaderboard.limit}
                      onChange={(e) =>
                        updateField("leaderboard", {
                          ...config.leaderboard,
                          limit: Number(e.target.value),
                        })
                      }
                      className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs tabular-nums outline-none focus:border-primary"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Flash Offer Countdown Timer */}
            <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-espresso">
                    Flash Offer Countdown Timer
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Live top banner that auto-hides the moment the timer ends.
                  </p>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-extrabold text-espresso">
                  <input
                    type="checkbox"
                    checked={config.flashOffer.enabled}
                    onChange={(e) =>
                      updateField("flashOffer", { ...config.flashOffer, enabled: e.target.checked })
                    }
                    className="size-5 accent-[#7C3AED]"
                  />
                  {config.flashOffer.enabled ? "ON" : "OFF"}
                </label>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-espresso">Badge</label>
                  <input
                    type="text"
                    value={config.flashOffer.badge}
                    onChange={(e) =>
                      updateField("flashOffer", { ...config.flashOffer, badge: e.target.value })
                    }
                    className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-espresso">Coupon Code</label>
                  <input
                    type="text"
                    value={config.flashOffer.couponCode}
                    onChange={(e) =>
                      updateField("flashOffer", {
                        ...config.flashOffer,
                        couponCode: e.target.value.toUpperCase(),
                      })
                    }
                    className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 font-mono text-xs uppercase outline-none focus:border-primary"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-espresso">Offer Headline</label>
                <input
                  type="text"
                  value={config.flashOffer.headline}
                  onChange={(e) =>
                    updateField("flashOffer", { ...config.flashOffer, headline: e.target.value })
                  }
                  className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-bold text-espresso">CTA Label</label>
                  <input
                    type="text"
                    value={config.flashOffer.ctaLabel}
                    onChange={(e) =>
                      updateField("flashOffer", { ...config.flashOffer, ctaLabel: e.target.value })
                    }
                    className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-espresso">CTA Link</label>
                  <input
                    type="text"
                    value={config.flashOffer.ctaUrl}
                    onChange={(e) =>
                      updateField("flashOffer", { ...config.flashOffer, ctaUrl: e.target.value })
                    }
                    className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs font-bold text-espresso">Ends At (Local Time)</label>
                <input
                  type="datetime-local"
                  value={
                    Number.isFinite(Date.parse(config.flashOffer.endsAt))
                      ? new Date(Date.parse(config.flashOffer.endsAt)).toISOString().slice(0, 16)
                      : ""
                  }
                  onChange={(e) => {
                    if (e.target.value) {
                      updateField("flashOffer", {
                        ...config.flashOffer,
                        endsAt: new Date(e.target.value).toISOString(),
                      });
                    }
                  }}
                  className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs outline-none focus:border-primary"
                />
              </div>
            </div>

            {/* Real-Data Social Proof Toasts */}
            <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-espresso">
                    Real-Data Social Proof Toasts
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    100% real verified activity only (first names only, stays hidden if 0 records).
                  </p>
                </div>
                <label className="flex cursor-pointer items-center gap-2 text-xs font-extrabold text-espresso">
                  <input
                    type="checkbox"
                    checked={config.socialProof.enabled}
                    onChange={(e) =>
                      updateField("socialProof", {
                        ...config.socialProof,
                        enabled: e.target.checked,
                      })
                    }
                    className="size-5 accent-[#7C3AED]"
                  />
                  {config.socialProof.enabled ? "ON" : "OFF"}
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-espresso">Interval (Seconds)</label>
                  <input
                    type="number"
                    min="6"
                    max="120"
                    value={config.socialProof.intervalSec}
                    onChange={(e) =>
                      updateField("socialProof", {
                        ...config.socialProof,
                        intervalSec: Number(e.target.value),
                      })
                    }
                    className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs tabular-nums outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-espresso">Max Shows / Session</label>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    value={config.socialProof.maxPerSession}
                    onChange={(e) =>
                      updateField("socialProof", {
                        ...config.socialProof,
                        maxPerSession: Number(e.target.value),
                      })
                    }
                    className="mt-1 h-9 w-full rounded-xl border border-border bg-background px-3 text-xs tabular-nums outline-none focus:border-primary"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs font-bold">
                {(
                  [
                    ["showOrders", "Service Orders"],
                    ["showSpins", "Spin Wins"],
                    ["showGiftBoxes", "Mystery Boxes"],
                    ["showSignups", "Referral Signups"],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex cursor-pointer items-center justify-between rounded-xl border border-border bg-background/60 p-3"
                  >
                    <span>{label}</span>
                    <input
                      type="checkbox"
                      checked={config.socialProof[key]}
                      onChange={(e) =>
                        updateField("socialProof", {
                          ...config.socialProof,
                          [key]: e.target.checked,
                        })
                      }
                      className="size-4 accent-[#7C3AED]"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* Referral Milestone Tiers CRUD */}
          <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Award className="size-5 text-primary" />
                <div>
                  <h2 className="font-display text-lg font-extrabold text-espresso">
                    Referral Milestone Tiers ({config.milestones.length}/8)
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Reward partners automatically as their referred friends order services.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (config.milestones.length >= 8) return;
                  const nextTier: MilestoneTier = {
                    id: `tier-${Date.now().toString(36)}`,
                    requiredOrders:
                      (config.milestones[config.milestones.length - 1]?.requiredOrders ?? 5) + 3,
                    title: "New Partner Tier",
                    rewardLabel: "+2 Bonus Spins & 15% Voucher",
                    bonusSpins: 2,
                    discountPct: 15,
                    badge: "Elite",
                  };
                  updateField("milestones", [...config.milestones, nextTier]);
                }}
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-bold text-white"
              >
                <Plus className="size-3.5" /> Add Tier
              </button>
            </div>

            <div className="space-y-3">
              {config.milestones.map((tier) => (
                <div
                  key={tier.id}
                  className="grid grid-cols-1 gap-3 rounded-xl border border-border bg-background/60 p-4 sm:grid-cols-2 lg:grid-cols-6"
                >
                  <div>
                    <label className="text-[10px] font-bold uppercase text-muted-foreground">Badge</label>
                    <input
                      type="text"
                      value={tier.badge}
                      onChange={(e) =>
                        updateField(
                          "milestones",
                          config.milestones.map((t) =>
                            t.id === tier.id ? { ...t, badge: e.target.value } : t,
                          ),
                        )
                      }
                      className="mt-0.5 h-8 w-full rounded-lg border border-border bg-card px-2 text-xs font-bold outline-none focus:border-primary"
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <label className="text-[10px] font-bold uppercase text-muted-foreground">Tier Title &amp; Reward</label>
                    <input
                      type="text"
                      value={tier.title}
                      onChange={(e) =>
                        updateField(
                          "milestones",
                          config.milestones.map((t) =>
                            t.id === tier.id ? { ...t, title: e.target.value } : t,
                          ),
                        )
                      }
                      className="mt-0.5 h-8 w-full rounded-lg border border-border bg-card px-2 text-xs font-semibold outline-none focus:border-primary"
                    />
                    <input
                      type="text"
                      value={tier.rewardLabel}
                      onChange={(e) =>
                        updateField(
                          "milestones",
                          config.milestones.map((t) =>
                            t.id === tier.id ? { ...t, rewardLabel: e.target.value } : t,
                          ),
                        )
                      }
                      className="mt-1 h-8 w-full rounded-lg border border-border bg-card px-2 text-[11px] outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-muted-foreground">Orders Req.</label>
                    <input
                      type="number"
                      min="1"
                      value={tier.requiredOrders}
                      onChange={(e) =>
                        updateField(
                          "milestones",
                          config.milestones.map((t) =>
                            t.id === tier.id
                              ? { ...t, requiredOrders: Number(e.target.value) }
                              : t,
                          ),
                        )
                      }
                      className="mt-0.5 h-8 w-full rounded-lg border border-border bg-card px-2 text-xs tabular-nums outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold uppercase text-muted-foreground">Spins / Disc %</label>
                    <div className="mt-0.5 flex gap-1.5">
                      <input
                        type="number"
                        min="0"
                        max="20"
                        value={tier.bonusSpins}
                        onChange={(e) =>
                          updateField(
                            "milestones",
                            config.milestones.map((t) =>
                              t.id === tier.id
                                ? { ...t, bonusSpins: Number(e.target.value) }
                                : t,
                            ),
                          )
                        }
                        title="Bonus Spins"
                        className="h-8 w-1/2 rounded-lg border border-border bg-card px-2 text-xs tabular-nums outline-none focus:border-primary"
                      />
                      <input
                        type="number"
                        min="0"
                        max="50"
                        value={tier.discountPct}
                        onChange={(e) =>
                          updateField(
                            "milestones",
                            config.milestones.map((t) =>
                              t.id === tier.id
                                ? { ...t, discountPct: Number(e.target.value) }
                                : t,
                            ),
                          )
                        }
                        title="Discount %"
                        className="h-8 w-1/2 rounded-lg border border-border bg-card px-2 text-xs tabular-nums outline-none focus:border-primary"
                      />
                    </div>
                  </div>
                  <div className="flex items-center justify-end">
                    <button
                      type="button"
                      disabled={config.milestones.length <= 1}
                      onClick={() =>
                        updateField(
                          "milestones",
                          config.milestones.filter((t) => t.id !== tier.id),
                        )
                      }
                      aria-label={`Delete ${tier.title}`}
                      className="grid size-8 place-items-center rounded-lg border border-border text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
