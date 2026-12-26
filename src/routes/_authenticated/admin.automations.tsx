import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  BarChart3,
  Clock,
  ExternalLink,
  Loader2,
  Mail,
  MessageCircle,
  Play,
  RefreshCw,
  Save,
  Send,
  TrendingUp,
  TriangleAlert,
  Zap,
} from "lucide-react";
import { adminAuthedFetch } from "@/lib/admin-auth-fetch";
import { confirmAction } from "@/components/ui/confirm-dialog";
import {
  DEFAULT_DRIP_CONFIG,
  formatCurrencyTotals,
  type AttributionBucket,
  type DripEngineConfig,
  type DripStepConfig,
  type ExecutiveDigestSummary,
} from "@/lib/drip-attribution";

export const Route = createFileRoute("/_authenticated/admin/automations")({
  head: () => ({
    meta: [
      { title: "Drip Engine & Ad Attribution — AYMO DIGITAL Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminAutomationsPage,
});

interface DripPreview {
  eligibleDay2: number;
  eligibleDay7: number;
  skipped: number;
  items: {
    leadId: string;
    name: string;
    email: string;
    step: "day2" | "day7";
    emailStatus: string;
    whatsappStatus: string;
  }[];
}

function Toggle({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="inline-flex items-center gap-2.5 text-sm font-medium text-foreground"
    >
      <span
        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${
          checked ? "bg-foreground" : "bg-muted-foreground/30"
        }`}
      >
        <span
          className={`inline-block size-3.5 rounded-full bg-background shadow transition-transform ${
            checked ? "translate-x-4.5" : "translate-x-1"
          }`}
        />
      </span>
      <span>{label}</span>
    </button>
  );
}

function AdminAutomationsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [runningDrip, setRunningDrip] = useState(false);
  const [sendingDigest, setSendingDigest] = useState<"daily" | "weekly" | null>(null);
  const [period, setPeriod] = useState<"daily" | "weekly">("weekly");
  const [dbReady, setDbReady] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  const [config, setConfig] = useState<DripEngineConfig>(DEFAULT_DRIP_CONFIG);
  const [attribution, setAttribution] = useState<AttributionBucket[]>([]);
  const [digest, setDigest] = useState<ExecutiveDigestSummary | null>(null);
  const [preview, setPreview] = useState<DripPreview | null>(null);

  const load = useCallback(async (selectedPeriod: "daily" | "weekly" = period) => {
    setLoading(true);
    try {
      const resp = await adminAuthedFetch(`/api/admin/automations?period=${selectedPeriod}`);
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        dbReady?: boolean;
        dbError?: string | null;
        config?: DripEngineConfig;
        attribution?: AttributionBucket[];
        digest?: ExecutiveDigestSummary | null;
        dripPreview?: DripPreview | null;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        setDbReady(false);
        setDbError(data.error || "Could not load automations.");
        return;
      }
      setDbReady(Boolean(data.dbReady));
      setDbError(data.dbError ?? null);
      if (data.config) setConfig(data.config);
      setAttribution(Array.isArray(data.attribution) ? data.attribution : []);
      setDigest(data.digest ?? null);
      setPreview(data.dripPreview ?? null);
    } catch {
      toast.error("Network error loading automations.");
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    void load(period);
  }, [load, period]);

  const updateStep = (stepKey: "day2" | "day7", patch: Partial<DripStepConfig>) => {
    setConfig((prev) => ({
      ...prev,
      [stepKey]: { ...prev[stepKey], ...patch },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const resp = await adminAuthedFetch("/api/admin/automations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "save_config",
          config: {
            enabled: config.enabled,
            day2: config.day2,
            day7: config.day7,
            digestEnabled: config.digestEnabled,
            digestFrequency: config.digestFrequency,
            digestEmailEnabled: config.digestEmailEnabled,
            digestWhatsappEnabled: config.digestWhatsappEnabled,
          },
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        config?: DripEngineConfig;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        toast.error(data.error || "Failed to save configuration.");
        return;
      }
      if (data.config) setConfig(data.config);
      toast.success("Automations & follow-up templates saved.");
      await load(period);
    } finally {
      setSaving(false);
    }
  };

  const handleRunDrip = async () => {
    const dueTotal = (preview?.eligibleDay2 ?? 0) + (preview?.eligibleDay7 ?? 0);
    const ok = await confirmAction({
      title: dueTotal > 0 ? `Send follow-ups to ${dueTotal} eligible lead(s)?` : "Run drip sequence check now?",
      description:
        "This immediately checks open leads older than Day 2 / Day 7 and sends configured Email/WhatsApp templates. Won, lost, replied, and already-followed-up leads are automatically skipped.",
      confirmLabel: "Run Drip Now",
    });
    if (!ok) return;

    setRunningDrip(true);
    try {
      const resp = await adminAuthedFetch("/api/admin/automations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "run_drip", dryRun: false }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        sentEmail?: number;
        sentWhatsApp?: number;
        failed?: number;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        toast.error(data.error || "Drip execution failed.");
        return;
      }
      toast.success(
        `Drip finished: ${data.sentEmail ?? 0} email(s) sent, ${data.sentWhatsApp ?? 0} WhatsApp sent${
          data.failed ? `, ${data.failed} failed` : ""
        }.`,
      );
      await load(period);
    } finally {
      setRunningDrip(false);
    }
  };

  const handleSendDigest = async (targetPeriod: "daily" | "weekly") => {
    setSendingDigest(targetPeriod);
    try {
      const resp = await adminAuthedFetch("/api/admin/automations", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "send_digest", period: targetPeriod }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        email?: string;
        whatsapp?: string;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        toast.error(data.error || "Failed to send digest.");
        return;
      }
      toast.success(
        `${targetPeriod === "weekly" ? "Weekly" : "Daily"} digest sent — Email: ${data.email}, WhatsApp: ${data.whatsapp}.`,
      );
    } finally {
      setSendingDigest(null);
    }
  };

  const totalLeads = attribution.reduce((s, a) => s + a.leads, 0);
  const totalWon = attribution.reduce((s, a) => s + (a.wonLeads || a.acceptedProposals), 0);

  return (
    <div className="space-y-8 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            <Zap className="size-3.5" /> Growth Automation &amp; Revenue Attribution
          </div>
          <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Lead Drip Engine &amp; Ad Attribution
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Automated Day 2 &amp; Day 7 follow-ups via Email/WhatsApp, campaign-to-revenue attribution, and scheduled executive digests.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/admin/integrations"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition hover:bg-muted"
          >
            API Keys <ExternalLink className="size-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => void load(period)}
            disabled={loading}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving || loading}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-4 text-xs font-semibold text-background transition hover:opacity-90 disabled:opacity-50"
          >
            {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
            Save Changes
          </button>
        </div>
      </div>

      {!dbReady && dbError && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200">
          <TriangleAlert className="mt-0.5 size-4 shrink-0" />
          <div>
            <p className="font-semibold">Database connection needed</p>
            <p className="mt-0.5 text-xs opacity-90">{dbError}</p>
          </div>
        </div>
      )}

      {/* Executive Revenue Digest Preview */}
      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
              <BarChart3 className="size-4" /> Executive Revenue Digest
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Automated daily summary at 8:00 PM PKT (plus weekly recap every Monday).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
              {(["daily", "weekly"] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`rounded-md px-3 py-1 text-xs font-medium capitalize transition ${
                    period === p
                      ? "bg-foreground text-background"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => void handleSendDigest("daily")}
              disabled={sendingDigest !== null}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-xs font-medium text-foreground transition hover:bg-muted disabled:opacity-50"
            >
              {sendingDigest === "daily" ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Send className="size-3.5" />
              )}
              Send Daily
            </button>
            <button
              type="button"
              onClick={() => void handleSendDigest("weekly")}
              disabled={sendingDigest !== null}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-foreground px-3 text-xs font-medium text-background transition hover:opacity-90 disabled:opacity-50"
            >
              {sendingDigest === "weekly" ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Send className="size-3.5" />
              )}
              Send Weekly
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: "Visitors", value: digest ? String(digest.visitors) : "—" },
            { label: "Page Views", value: digest ? String(digest.pageViews) : "—" },
            { label: "New Leads", value: digest ? String(digest.newLeads) : "—" },
            { label: "Bookings", value: digest ? String(digest.bookings) : "—" },
            {
              label: "Collected",
              value: digest ? formatCurrencyTotals(digest.collectedRevenueByCurrency) : "—",
            },
            {
              label: "Pending",
              value: digest ? formatCurrencyTotals(digest.pendingRevenueByCurrency) : "—",
            },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-border bg-background p-3.5">
              <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {stat.label}
              </div>
              <div className="mt-1 truncate text-lg font-bold text-foreground">{stat.value}</div>
            </div>
          ))}
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-6 border-t border-border pt-4">
          <Toggle
            checked={config.digestEnabled}
            onChange={(next) => setConfig((prev) => ({ ...prev, digestEnabled: next }))}
            label="Auto-send Digest"
          />
          <Toggle
            checked={config.digestEmailEnabled}
            onChange={(next) => setConfig((prev) => ({ ...prev, digestEmailEnabled: next }))}
            label="Email"
          />
          <Toggle
            checked={config.digestWhatsappEnabled}
            onChange={(next) => setConfig((prev) => ({ ...prev, digestWhatsappEnabled: next }))}
            label="WhatsApp"
          />
          <select
            value={config.digestFrequency}
            onChange={(e) =>
              setConfig((prev) => ({
                ...prev,
                digestFrequency: e.target.value as "daily" | "weekly" | "both",
              }))
            }
            className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs font-medium text-foreground"
            aria-label="Digest frequency"
          >
            <option value="both">Daily + Weekly (Mon)</option>
            <option value="daily">Daily only</option>
            <option value="weekly">Weekly only (Mon)</option>
          </select>
        </div>
      </section>

      {/* Ad Attribution Breakdown */}
      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
              <TrendingUp className="size-4" /> Ad Attribution (Last 90 Days)
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Tracks <code className="rounded bg-muted px-1">utm_source</code>,{" "}
              <code className="rounded bg-muted px-1">utm_campaign</code>,{" "}
              <code className="rounded bg-muted px-1">fbclid</code>, and{" "}
              <code className="rounded bg-muted px-1">gclid</code> from first landing to paid invoice.
            </p>
          </div>
          <div className="text-xs font-medium text-muted-foreground">
            {totalLeads} leads · {totalWon} converted
          </div>
        </div>

        <div className="mt-4 overflow-x-auto rounded-xl border border-border">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/40 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                <th className="px-4 py-3">Channel</th>
                <th className="px-4 py-3">Campaign</th>
                <th className="px-4 py-3 text-right">Leads</th>
                <th className="px-4 py-3 text-right">Won / Signed</th>
                <th className="px-4 py-3 text-right">Conv. Rate</th>
                <th className="px-4 py-3 text-right">Paid Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-background">
              {attribution.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-muted-foreground">
                    {loading
                      ? "Loading attribution data..."
                      : "No leads recorded yet. New form submissions automatically capture traffic source & ad click IDs."}
                  </td>
                </tr>
              ) : (
                attribution.map((row) => (
                  <tr key={`${row.channel}-${row.campaign}`} className="transition hover:bg-muted/20">
                    <td className="px-4 py-3 font-medium text-foreground">{row.channel}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.campaign}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-foreground">{row.leads}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-foreground">
                      {row.wonLeads || row.acceptedProposals}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-foreground">
                      {row.conversionRate}%
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums text-foreground">
                      {formatCurrencyTotals(row.paidRevenueByCurrency)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Automated Lead Follow-up Drip Engine */}
      <section className="space-y-4 rounded-2xl border border-border bg-card p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-foreground">
              <Clock className="size-4" /> Automated Lead Follow-up Sequence (Drip Engine)
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Runs daily at 10:00 AM PKT. Automatically skips leads marked Won, Lost, Replied, or Closed. Available tags:{" "}
              <code className="rounded bg-muted px-1">{"{{first_name}}"}</code>{" "}
              <code className="rounded bg-muted px-1">{"{{name}}"}</code>{" "}
              <code className="rounded bg-muted px-1">{"{{service}}"}</code>{" "}
              <code className="rounded bg-muted px-1">{"{{company}}"}</code>
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <Toggle
              checked={config.enabled}
              onChange={(next) => setConfig((prev) => ({ ...prev, enabled: next }))}
              label={config.enabled ? "Drip Engine ON" : "Drip Engine OFF"}
            />
            <button
              type="button"
              onClick={handleRunDrip}
              disabled={runningDrip}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-foreground px-3.5 text-xs font-semibold text-background transition hover:opacity-90 disabled:opacity-50"
            >
              {runningDrip ? <Loader2 className="size-3.5 animate-spin" /> : <Play className="size-3.5" />}
              Run Drip Now ({(preview?.eligibleDay2 ?? 0) + (preview?.eligibleDay7 ?? 0)} due)
            </button>
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {(["day2", "day7"] as const).map((stepKey) => {
            const step = config[stepKey];
            const label = stepKey === "day2" ? "Day 2 Follow-up" : "Day 7 Follow-up";
            const dueCount = stepKey === "day2" ? (preview?.eligibleDay2 ?? 0) : (preview?.eligibleDay7 ?? 0);
            return (
              <div key={stepKey} className="space-y-4 rounded-xl border border-border bg-background p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-semibold text-foreground">{label}</h3>
                    <p className="text-xs text-muted-foreground">
                      Trigger after {step.delayHours} hours · {dueCount} eligible now
                    </p>
                  </div>
                  <Toggle
                    checked={step.enabled}
                    onChange={(next) => updateStep(stepKey, { enabled: next })}
                    label={step.enabled ? "ON" : "OFF"}
                  />
                </div>

                <div className="flex flex-wrap items-center gap-5 border-y border-border py-3">
                  <Toggle
                    checked={step.emailEnabled}
                    onChange={(next) => updateStep(stepKey, { emailEnabled: next })}
                    label="Email"
                  />
                  <Toggle
                    checked={step.whatsappEnabled}
                    onChange={(next) => updateStep(stepKey, { whatsappEnabled: next })}
                    label="WhatsApp"
                  />
                  <label className="ml-auto inline-flex items-center gap-2 text-xs text-muted-foreground">
                    Delay (hrs)
                    <input
                      type="number"
                      min={1}
                      max={2160}
                      value={step.delayHours}
                      onChange={(e) =>
                        updateStep(stepKey, {
                          delayHours: Math.max(1, Math.min(2160, Number(e.target.value) || 48)),
                        })
                      }
                      className="h-7 w-16 rounded-md border border-border bg-card px-2 text-xs text-foreground"
                    />
                  </label>
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <Mail className="size-3.5" /> Email Subject
                  </label>
                  <input
                    type="text"
                    value={step.subject}
                    onChange={(e) => updateStep(stepKey, { subject: e.target.value })}
                    className="h-9 w-full rounded-lg border border-border bg-card px-3 text-sm text-foreground"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-muted-foreground">Email Body</label>
                  <textarea
                    rows={5}
                    value={step.emailBody}
                    onChange={(e) => updateStep(stepKey, { emailBody: e.target.value })}
                    className="w-full rounded-lg border border-border bg-card p-3 text-sm text-foreground"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                    <MessageCircle className="size-3.5" /> WhatsApp Message
                  </label>
                  <textarea
                    rows={3}
                    value={step.whatsappBody}
                    onChange={(e) => updateStep(stepKey, { whatsappBody: e.target.value })}
                    className="w-full rounded-lg border border-border bg-card p-3 text-sm text-foreground"
                  />
                </div>
              </div>
            );
          })}
        </div>

        {preview && preview.items.length > 0 && (
          <div className="rounded-xl border border-border bg-background p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Queued Follow-ups Preview ({preview.items.length})
            </div>
            <div className="mt-2 divide-y divide-border text-xs">
              {preview.items.slice(0, 10).map((item) => (
                <div key={item.leadId} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <div>
                    <span className="font-semibold text-foreground">{item.name}</span>{" "}
                    <span className="text-muted-foreground">({item.email})</span>
                  </div>
                  <div className="font-medium text-muted-foreground">
                    {item.step === "day2" ? "Day 2" : "Day 7"} · Email: {item.emailStatus} · WA: {item.whatsappStatus}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
