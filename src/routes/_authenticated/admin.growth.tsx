import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ArrowRight,
  CalendarClock,
  Check,
  DollarSign,
  Flame,
  Gift,
  Loader2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Save,
  Snowflake,
  ThermometerSun,
  Trash2,
  TrendingUp,
} from "lucide-react";
import { adminAuthedFetch } from "@/lib/admin-auth-fetch";
import { confirmAction } from "@/components/ui/confirm-dialog";
import { formatMoney } from "@/lib/payments-helpers";
import type {
  BillingCycle,
  ReferralStoreState,
  RetainerRecord,
} from "@/lib/growth-ops-helpers";

export const Route = createFileRoute("/_authenticated/admin/growth")({
  head: () => ({
    meta: [
      { title: "Growth, Profit & Referrals — AYMO DIGITAL Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminGrowthHubPage,
});

interface ProjectProfitRow {
  id: string;
  title: string;
  status: string;
  clientId: string | null;
  budgetUsd: number;
  paidRevenue: number;
  teamCost: number;
  toolCost: number;
  otherCost: number;
  totalCost: number;
  netProfit: number;
  marginPct: number;
  health: "profitable" | "break_even" | "loss";
  currency: string;
  notes?: string;
}

interface GrowthOpsSnapshot {
  ok: boolean;
  error?: string;
  referrals: ReferralStoreState;
  retainers: RetainerRecord[];
  retainerSummary: {
    activeCount: number;
    dueTodayCount: number;
    mrrUsdApprox: number;
    arrUsdApprox: number;
  };
  projects: ProjectProfitRow[];
  leadScoreSummary: {
    hot: number;
    warm: number;
    cold: number;
    total: number;
  };
  clients: Array<{ id: string; name: string; email: string }>;
}

type TabKey = "retainers" | "profit" | "referrals" | "scores";

interface CostDraft {
  teamCost: string;
  toolCost: string;
  otherCost: string;
  notes: string;
}

function AdminGrowthHubPage() {
  const [tab, setTab] = useState<TabKey>("retainers");
  const [data, setData] = useState<GrowthOpsSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [runningCron, setRunningCron] = useState(false);

  // Add retainer form
  const [showAddRetainer, setShowAddRetainer] = useState(false);
  const [clientPick, setClientPick] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [service, setService] = useState("Monthly SEO & Growth Retainer");
  const [amount, setAmount] = useState("1200");
  const [currency, setCurrency] = useState<"USD" | "GBP" | "EUR" | "PKR" | "AED">("USD");
  const [cycle, setCycle] = useState<BillingCycle>("monthly");
  const [nextBillingDate, setNextBillingDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );
  const [autoSendEmail, setAutoSendEmail] = useState(true);
  const [creatingRetainer, setCreatingRetainer] = useState(false);

  // Project cost inline drafts
  const [costDrafts, setCostDrafts] = useState<Record<string, CostDraft>>({});

  // Referral settings
  const [refEnabled, setRefEnabled] = useState(true);
  const [refRate, setRefRate] = useState("10");
  const [savingRefSettings, setSavingRefSettings] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await adminAuthedFetch("/api/admin/growth-ops");
      const json = (await resp.json().catch(() => ({}))) as GrowthOpsSnapshot;
      if (!resp.ok || !json.ok) {
        toast.error(json.error || "Could not load Growth Hub data.");
        return;
      }
      setData(json);
      setRefEnabled(json.referrals.enabled);
      setRefRate(String(json.referrals.defaultRatePct));
      const drafts: Record<string, CostDraft> = {};
      for (const p of json.projects) {
        drafts[p.id] = {
          teamCost: String(p.teamCost || 0),
          toolCost: String(p.toolCost || 0),
          otherCost: String(p.otherCost || 0),
          notes: p.notes || "",
        };
      }
      setCostDrafts(drafts);
    } catch {
      toast.error("Network error while loading Growth Hub.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function onSelectClient(id: string) {
    setClientPick(id);
    const match = data?.clients.find((c) => c.id === id);
    if (match) {
      setClientName(match.name);
      setClientEmail(match.email);
    }
  }

  async function handleCreateRetainer(e: React.FormEvent) {
    e.preventDefault();
    setCreatingRetainer(true);
    try {
      const resp = await adminAuthedFetch("/api/admin/growth-ops", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "create_retainer",
          clientId: clientPick || null,
          clientName,
          clientEmail,
          service,
          amount: Number(amount),
          currency,
          cycle,
          nextBillingDate,
          autoSendEmail,
        }),
      });
      const json = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok || !json.ok) {
        toast.error(json.error || "Failed to create retainer.");
        return;
      }
      toast.success("Retainer subscription added.");
      setShowAddRetainer(false);
      setClientPick("");
      setClientName("");
      setClientEmail("");
      await load();
    } finally {
      setCreatingRetainer(false);
    }
  }

  async function handleRetainerStatus(id: string, status: "active" | "paused" | "cancelled") {
    setBusyId(id);
    try {
      const resp = await adminAuthedFetch("/api/admin/growth-ops", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "set_retainer_status", id, status }),
      });
      const json = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok || !json.ok) {
        toast.error(json.error || "Failed to update retainer.");
        return;
      }
      toast.success(`Retainer ${status}.`);
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function handleDeleteRetainer(id: string, name: string) {
    const ok = await confirmAction({
      title: "Delete retainer subscription?",
      description: `Remove recurring billing for ${name}. Existing invoices will remain intact.`,
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!ok) return;
    setBusyId(id);
    try {
      const resp = await adminAuthedFetch("/api/admin/growth-ops", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "delete_retainer", id }),
      });
      const json = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok || !json.ok) {
        toast.error(json.error || "Could not delete retainer.");
        return;
      }
      toast.success("Retainer deleted.");
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function handleRunDueRetainers() {
    setRunningCron(true);
    try {
      const resp = await adminAuthedFetch("/api/admin/growth-ops", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "run_due_retainers" }),
      });
      const json = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        generated?: number;
        skipped?: number;
        errors?: string[];
        error?: string;
      };
      if (!resp.ok || !json.ok) {
        toast.error(json.error || "Could not run retainer invoices.");
        return;
      }
      toast.success(
        `Generated ${json.generated ?? 0} due invoice(s), skipped ${json.skipped ?? 0}.`,
      );
      if (Array.isArray(json.errors) && json.errors.length > 0) {
        toast.error(json.errors[0] || "Some retainer invoices failed.");
      }
      await load();
    } finally {
      setRunningCron(false);
    }
  }

  async function handleSaveProjectCost(projectId: string, projectCurrency: string) {
    const draft = costDrafts[projectId];
    if (!draft) return;
    setBusyId(projectId);
    try {
      const resp = await adminAuthedFetch("/api/admin/growth-ops", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "save_project_cost",
          projectId,
          teamCost: Number(draft.teamCost || 0),
          toolCost: Number(draft.toolCost || 0),
          otherCost: Number(draft.otherCost || 0),
          currency: projectCurrency || "USD",
          ...(draft.notes.trim() ? { notes: draft.notes.trim() } : {}),
        }),
      });
      const json = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok || !json.ok) {
        toast.error(json.error || "Failed to save project costs.");
        return;
      }
      toast.success("Project costs saved.");
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function handleMarkCommissionPaid(commissionId: string) {
    setBusyId(commissionId);
    try {
      const resp = await adminAuthedFetch("/api/admin/growth-ops", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "mark_commission_paid", commissionId }),
      });
      const json = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok || !json.ok) {
        toast.error(json.error || "Failed to update commission.");
        return;
      }
      toast.success("Commission marked as paid.");
      await load();
    } finally {
      setBusyId(null);
    }
  }

  async function handleSaveReferralSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavingRefSettings(true);
    try {
      const resp = await adminAuthedFetch("/api/admin/growth-ops", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "update_referral_settings",
          defaultRatePct: Number(refRate || 10),
          enabled: refEnabled,
        }),
      });
      const json = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok || !json.ok) {
        toast.error(json.error || "Failed to save referral settings.");
        return;
      }
      toast.success("Referral settings saved.");
      await load();
    } finally {
      setSavingRefSettings(false);
    }
  }

  const totalNetProfit = (data?.projects ?? []).reduce((acc, p) => acc + p.netProfit, 0);
  const totalRevenue = (data?.projects ?? []).reduce(
    (acc, p) => acc + (p.paidRevenue > 0 ? p.paidRevenue : p.budgetUsd),
    0,
  );
  const pendingCommTotal = (data?.referrals.commissions ?? [])
    .filter((c) => c.status === "pending")
    .reduce((acc, c) => acc + Number(c.commissionAmount || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Growth, Profit &amp; Referrals
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Recurring retainer auto-billing, per-project Net Profit, partner referral payouts, and
            live lead temperature scoring.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleRunDueRetainers()}
            disabled={runningCron}
            className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-4 py-2 text-xs font-semibold text-background hover:opacity-90 disabled:opacity-60"
          >
            {runningCron ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            Run Due Invoices Now
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-border pb-3">
        {(
          [
            { id: "retainers", label: "Retainers & MRR", icon: CalendarClock },
            { id: "profit", label: "Project Profit Tracker", icon: TrendingUp },
            { id: "referrals", label: "Referral Ledger", icon: Gift },
            { id: "scores", label: "Lead Scores", icon: Flame },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                active
                  ? "bg-foreground text-background"
                  : "border border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              <item.icon className="h-3.5 w-3.5" />
              {item.label}
            </button>
          );
        })}
      </div>

      {loading && !data ? (
        <div className="grid min-h-[280px] place-items-center rounded-xl border border-border bg-card">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </div>
      ) : data ? (
        <>
          {/* TAB 1: RETAINERS & MRR */}
          {tab === "retainers" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <MetricCard label="Active Retainers" value={String(data.retainerSummary.activeCount)} sub="Recurring clients" />
                <MetricCard label="Estimated MRR" value={formatMoney(data.retainerSummary.mrrUsdApprox, "USD")} sub="Monthly recurring revenue" />
                <MetricCard label="Projected ARR" value={formatMoney(data.retainerSummary.arrUsdApprox, "USD")} sub="Annualized run rate" />
                <MetricCard label="Due Today" value={String(data.retainerSummary.dueTodayCount)} sub="Ready to auto-invoice" />
              </div>

              <div className="rounded-xl border border-border bg-card p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-base font-semibold text-foreground">
                      Recurring Retainer Subscriptions
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      Cron runs daily at 06:00 UTC (`/api/cron/retainers`) to generate &amp; email
                      due invoices automatically.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddRetainer((v) => !v)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-3.5 py-2 text-xs font-semibold text-background hover:opacity-90"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {showAddRetainer ? "Close Form" : "Add Retainer"}
                  </button>
                </div>

                {showAddRetainer && (
                  <form
                    onSubmit={(e) => void handleCreateRetainer(e)}
                    className="mb-6 grid grid-cols-1 gap-3 rounded-xl border border-border bg-muted/30 p-4 md:grid-cols-3"
                  >
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">
                        Link Existing Client (optional)
                      </label>
                      <select
                        value={clientPick}
                        onChange={(e) => onSelectClient(e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
                      >
                        <option value="">— Manual entry —</option>
                        {data.clients.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name} ({c.email})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">Client Name</label>
                      <input
                        required
                        value={clientName}
                        onChange={(e) => setClientName(e.target.value)}
                        placeholder="Acme Ltd"
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">Client Email</label>
                      <input
                        required
                        type="email"
                        value={clientEmail}
                        onChange={(e) => setClientEmail(e.target.value)}
                        placeholder="founder@company.com"
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="space-y-1 md:col-span-2">
                      <label className="text-xs font-medium text-muted-foreground">Service / Plan</label>
                      <input
                        required
                        value={service}
                        onChange={(e) => setService(e.target.value)}
                        placeholder="Monthly SEO, Ads & Hosting Retainer"
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">Amount</label>
                        <input
                          required
                          type="number"
                          min={1}
                          step="0.01"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-muted-foreground">Currency</label>
                        <select
                          value={currency}
                          onChange={(e) =>
                            setCurrency(e.target.value as "USD" | "GBP" | "EUR" | "PKR" | "AED")
                          }
                          className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
                        >
                          <option value="USD">USD</option>
                          <option value="GBP">GBP</option>
                          <option value="EUR">EUR</option>
                          <option value="PKR">PKR</option>
                          <option value="AED">AED</option>
                        </select>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">Billing Cycle</label>
                      <select
                        value={cycle}
                        onChange={(e) => setCycle(e.target.value as BillingCycle)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
                      >
                        <option value="monthly">Monthly</option>
                        <option value="quarterly">Quarterly</option>
                        <option value="yearly">Yearly</option>
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-medium text-muted-foreground">Next Billing Date</label>
                      <input
                        required
                        type="date"
                        value={nextBillingDate}
                        onChange={(e) => setNextBillingDate(e.target.value)}
                        className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
                      />
                    </div>
                    <div className="flex items-end justify-between gap-2">
                      <label className="inline-flex items-center gap-2 text-xs text-foreground">
                        <input
                          type="checkbox"
                          checked={autoSendEmail}
                          onChange={(e) => setAutoSendEmail(e.target.checked)}
                        />
                        Auto-email invoice
                      </label>
                      <button
                        type="submit"
                        disabled={creatingRetainer}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-4 py-2 text-xs font-semibold text-background disabled:opacity-60"
                      >
                        {creatingRetainer && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                        Save Retainer
                      </button>
                    </div>
                  </form>
                )}

                {data.retainers.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">
                    No retainer subscriptions yet. Click &ldquo;Add Retainer&rdquo; to automate
                    monthly SEO, Ads, or Hosting billing.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[760px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-border text-[11px] font-semibold uppercase text-muted-foreground">
                          <th className="py-2.5 pr-4">Client</th>
                          <th className="py-2.5 pr-4">Service</th>
                          <th className="py-2.5 pr-4">Amount</th>
                          <th className="py-2.5 pr-4">Cycle</th>
                          <th className="py-2.5 pr-4">Next Billing</th>
                          <th className="py-2.5 pr-4">Status</th>
                          <th className="py-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {data.retainers.map((r) => (
                          <tr key={r.id}>
                            <td className="py-3 pr-4">
                              <p className="font-semibold text-foreground">{r.clientName}</p>
                              <p className="text-[11px] text-muted-foreground">{r.clientEmail}</p>
                            </td>
                            <td className="py-3 pr-4 text-foreground">{r.service}</td>
                            <td className="py-3 pr-4 font-semibold text-foreground">
                              {formatMoney(r.amount, r.currency)}
                            </td>
                            <td className="py-3 pr-4 capitalize text-muted-foreground">{r.cycle}</td>
                            <td className="py-3 pr-4 font-mono text-muted-foreground">
                              {r.nextBillingDate}
                              {r.lastInvoiceNumber && (
                                <span className="block text-[10px]">
                                  Last: #{r.lastInvoiceNumber}
                                </span>
                              )}
                            </td>
                            <td className="py-3 pr-4">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                                  r.status === "active"
                                    ? "bg-emerald-500/10 text-emerald-700"
                                    : r.status === "paused"
                                      ? "bg-amber-500/10 text-amber-700"
                                      : "bg-muted text-muted-foreground"
                                }`}
                              >
                                {r.status}
                              </span>
                            </td>
                            <td className="py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                {r.status === "active" ? (
                                  <button
                                    type="button"
                                    disabled={busyId === r.id}
                                    onClick={() => void handleRetainerStatus(r.id, "paused")}
                                    className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-[11px] font-medium hover:bg-muted"
                                  >
                                    <Pause className="h-3 w-3" /> Pause
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    disabled={busyId === r.id}
                                    onClick={() => void handleRetainerStatus(r.id, "active")}
                                    className="inline-flex items-center gap-1 rounded-md border border-border px-2.5 py-1 text-[11px] font-medium hover:bg-muted"
                                  >
                                    <Play className="h-3 w-3" /> Resume
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={busyId === r.id}
                                  onClick={() => void handleDeleteRetainer(r.id, r.clientName)}
                                  className="inline-flex items-center gap-1 rounded-md border border-rose-200 px-2 py-1 text-[11px] text-rose-600 hover:bg-rose-50"
                                  aria-label={`Delete ${r.clientName} retainer`}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: PROJECT PROFIT TRACKER */}
          {tab === "profit" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <MetricCard label="Tracked Revenue" value={formatMoney(totalRevenue, "USD")} sub="Paid invoices / budget" />
                <MetricCard
                  label="Total Net Profit"
                  value={formatMoney(totalNetProfit, "USD")}
                  sub="Revenue − Team, Tool & Other costs"
                />
                <MetricCard
                  label="Avg Margin"
                  value={`${totalRevenue > 0 ? ((totalNetProfit / totalRevenue) * 100).toFixed(1) : "0.0"}%`}
                  sub={`${data.projects.length} project(s) tracked`}
                />
              </div>

              <div className="rounded-xl border border-border bg-card p-5">
                <div className="mb-4">
                  <h2 className="text-base font-semibold text-foreground">
                    Real Project Net Profit Tracker
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Enter actual team labor, software/tool, and misc costs per project to calculate
                    true Net Profit and Margin %.
                  </p>
                </div>

                {data.projects.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">
                    No projects found in the Client Portal yet.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[960px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-border text-[11px] font-semibold uppercase text-muted-foreground">
                          <th className="py-2.5 pr-3">Project</th>
                          <th className="py-2.5 pr-3">Revenue (USD)</th>
                          <th className="py-2.5 pr-3">Team Cost</th>
                          <th className="py-2.5 pr-3">Tool Cost</th>
                          <th className="py-2.5 pr-3">Other Cost</th>
                          <th className="py-2.5 pr-3">Net Profit</th>
                          <th className="py-2.5 pr-3">Margin</th>
                          <th className="py-2.5 text-right">Save</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {data.projects.map((p) => {
                          const draft = costDrafts[p.id] ?? {
                            teamCost: "0",
                            toolCost: "0",
                            otherCost: "0",
                            notes: "",
                          };
                          const rev = p.paidRevenue > 0 ? p.paidRevenue : p.budgetUsd;
                          const liveCost =
                            Number(draft.teamCost || 0) +
                            Number(draft.toolCost || 0) +
                            Number(draft.otherCost || 0);
                          const liveProfit = rev - liveCost;
                          const liveMargin = rev > 0 ? (liveProfit / rev) * 100 : liveCost > 0 ? -100 : 0;

                          return (
                            <tr key={p.id}>
                              <td className="py-3 pr-3">
                                <p className="font-semibold text-foreground">{p.title}</p>
                                <p className="text-[10px] capitalize text-muted-foreground">
                                  {p.status} · {p.paidRevenue > 0 ? "Paid Inv" : "Est Budget"}
                                </p>
                              </td>
                              <td className="py-3 pr-3 font-semibold text-foreground">
                                {formatMoney(rev, "USD")}
                              </td>
                              {(["teamCost", "toolCost", "otherCost"] as const).map((field) => (
                                <td key={field} className="py-3 pr-3">
                                  <input
                                    type="number"
                                    min={0}
                                    step="0.01"
                                    value={draft[field]}
                                    onChange={(e) =>
                                      setCostDrafts((prev) => ({
                                        ...prev,
                                        [p.id]: { ...draft, [field]: e.target.value },
                                      }))
                                    }
                                    className="w-24 rounded-md border border-border bg-background px-2 py-1 text-xs"
                                  />
                                </td>
                              ))}
                              <td
                                className={`py-3 pr-3 font-bold ${
                                  liveProfit > 0
                                    ? "text-emerald-700"
                                    : liveProfit < 0
                                      ? "text-rose-600"
                                      : "text-muted-foreground"
                                }`}
                              >
                                {formatMoney(liveProfit, "USD")}
                              </td>
                              <td className="py-3 pr-3">
                                <span
                                  className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                                    liveProfit > 0
                                      ? "bg-emerald-500/10 text-emerald-700"
                                      : liveProfit < 0
                                        ? "bg-rose-500/10 text-rose-600"
                                        : "bg-muted text-muted-foreground"
                                  }`}
                                >
                                  {liveMargin.toFixed(1)}%
                                </span>
                              </td>
                              <td className="py-3 text-right">
                                <button
                                  type="button"
                                  disabled={busyId === p.id}
                                  onClick={() => void handleSaveProjectCost(p.id, p.currency)}
                                  className="inline-flex items-center gap-1 rounded-md bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background disabled:opacity-60"
                                >
                                  {busyId === p.id ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <Save className="h-3 w-3" />
                                  )}
                                  Save
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: REFERRAL LEDGER */}
          {tab === "referrals" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <MetricCard label="Active Partner Codes" value={String(data.referrals.codes.length)} sub="Issued to portal clients" />
                <MetricCard label="Pending Payouts" value={formatMoney(pendingCommTotal, "USD")} sub="Awaiting manual transfer" />
                <MetricCard label="Total Rewards Logged" value={String(data.referrals.commissions.length)} sub="Triggered on paid invoices" />
              </div>

              <form
                onSubmit={(e) => void handleSaveReferralSettings(e)}
                className="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-border bg-card p-5"
              >
                <div className="flex flex-wrap items-end gap-4">
                  <label className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
                    <input
                      type="checkbox"
                      checked={refEnabled}
                      onChange={(e) => setRefEnabled(e.target.checked)}
                    />
                    Referral Program Enabled
                  </label>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-muted-foreground">
                      Default Commission Rate (%)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={50}
                      value={refRate}
                      onChange={(e) => setRefRate(e.target.value)}
                      className="w-24 rounded-lg border border-border bg-background px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={savingRefSettings}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-4 py-2 text-xs font-semibold text-background disabled:opacity-60"
                >
                  {savingRefSettings ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
                  Save Program Settings
                </button>
              </form>

              <div className="rounded-xl border border-border bg-card p-5">
                <h2 className="mb-3 text-base font-semibold text-foreground">
                  Commission Payout Ledger
                </h2>
                {data.referrals.commissions.length === 0 ? (
                  <p className="py-8 text-center text-sm text-muted-foreground">
                    No referral commissions logged yet. Clients can grab their link in the portal
                    at <span className="font-mono">/clients/referrals</span>.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[740px] text-left text-xs">
                      <thead>
                        <tr className="border-b border-border text-[11px] font-semibold uppercase text-muted-foreground">
                          <th className="py-2.5 pr-4">Date</th>
                          <th className="py-2.5 pr-4">Referrer</th>
                          <th className="py-2.5 pr-4">Referred Client</th>
                          <th className="py-2.5 pr-4">Invoice</th>
                          <th className="py-2.5 pr-4">Reward</th>
                          <th className="py-2.5 pr-4">Status</th>
                          <th className="py-2.5 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {data.referrals.commissions.map((cm) => (
                          <tr key={cm.id}>
                            <td className="py-3 pr-4 text-muted-foreground">
                              {new Date(cm.createdAt).toLocaleDateString()}
                            </td>
                            <td className="py-3 pr-4">
                              <p className="font-medium text-foreground">{cm.referrerEmail}</p>
                              <p className="font-mono text-[10px] text-muted-foreground">{cm.code}</p>
                            </td>
                            <td className="py-3 pr-4 text-foreground">{cm.referredClientName}</td>
                            <td className="py-3 pr-4 font-mono text-muted-foreground">
                              #{cm.invoiceNumber}
                            </td>
                            <td className="py-3 pr-4 font-semibold text-foreground">
                              {formatMoney(cm.commissionAmount, cm.currency)} ({cm.ratePct}%)
                            </td>
                            <td className="py-3 pr-4">
                              <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                                  cm.status === "paid"
                                    ? "bg-emerald-500/10 text-emerald-700"
                                    : "bg-amber-500/10 text-amber-700"
                                }`}
                              >
                                {cm.status === "paid" ? "Paid" : "Pending"}
                              </span>
                            </td>
                            <td className="py-3 text-right">
                              {cm.status === "pending" ? (
                                <button
                                  type="button"
                                  disabled={busyId === cm.id}
                                  onClick={() => void handleMarkCommissionPaid(cm.id)}
                                  className="inline-flex items-center gap-1 rounded-md bg-foreground px-2.5 py-1 text-[11px] font-semibold text-background disabled:opacity-60"
                                >
                                  <Check className="h-3 w-3" /> Mark Paid
                                </button>
                              ) : (
                                <span className="text-[11px] text-muted-foreground">
                                  {cm.paidAt ? new Date(cm.paidAt).toLocaleDateString() : "Settled"}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: LEAD SCORES */}
          {tab === "scores" && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-rose-700">
                    <span>Hot Leads (70–100)</span>
                    <Flame className="h-4 w-4" />
                  </div>
                  <p className="mt-2 font-heading text-3xl font-bold text-rose-900">
                    {data.leadScoreSummary.hot}
                  </p>
                  <p className="mt-1 text-[11px] text-rose-700/80">High budget, call booked, or referral</p>
                </div>

                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-amber-700">
                    <span>Warm Leads (40–69)</span>
                    <ThermometerSun className="h-4 w-4" />
                  </div>
                  <p className="mt-2 font-heading text-3xl font-bold text-amber-900">
                    {data.leadScoreSummary.warm}
                  </p>
                  <p className="mt-1 text-[11px] text-amber-700/80">Audit, ROI tool, or qualified inquiry</p>
                </div>

                <div className="rounded-xl border border-border bg-card p-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                    <span>Cold Leads (0–39)</span>
                    <Snowflake className="h-4 w-4" />
                  </div>
                  <p className="mt-2 font-heading text-3xl font-bold text-foreground">
                    {data.leadScoreSummary.cold}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">Nurture via Day 2/7 drip engine</p>
                </div>

                <div className="rounded-xl border border-border bg-card p-5">
                  <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                    <span>Total Scored Leads</span>
                    <DollarSign className="h-4 w-4" />
                  </div>
                  <p className="mt-2 font-heading text-3xl font-bold text-foreground">
                    {data.leadScoreSummary.total}
                  </p>
                  <p className="mt-1 text-[11px] text-muted-foreground">Real-time CRM pipeline scoring</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-card p-6">
                <div>
                  <h2 className="text-base font-semibold text-foreground">
                    View per-lead score badges inside CRM Pipeline
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Every lead displays its live Hot / Warm / Cold score with hover breakdown
                    reasons (budget, paid ads, discovery call, referral, work email).
                  </p>
                </div>
                <Link
                  to="/admin/crm"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-foreground px-4 py-2 text-xs font-semibold text-background hover:opacity-90"
                >
                  Open CRM Pipeline <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          )}
        </>
      ) : null}
    </div>
  );
}

function MetricCard({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-2 font-heading text-2xl font-bold text-foreground">{value}</p>
      <p className="mt-1 text-[11px] text-muted-foreground">{sub}</p>
    </div>
  );
}
