import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  Loader2,
  MessageCircle,
  Printer,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import type { ShareableBriefRecord, CompetitorBattlecard, ScopeEstimateResult } from "@/lib/batch2-helpers";
import type { LiveAuditReport } from "@/lib/free-audit-helpers";
import { formatTrackMoney } from "@/lib/batch1-data";

export const Route = createFileRoute("/brief/$id")({
  head: () => ({
    meta: [
      { title: "Executive Brief — AYMO Digital" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ShareableBriefPage,
});

function ShareableBriefPage() {
  const { id } = Route.useParams();
  const [brief, setBrief] = useState<ShareableBriefRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/briefs/${encodeURIComponent(id)}`);
        const data = (await res.json().catch(() => ({}))) as {
          ok?: boolean;
          brief?: ShareableBriefRecord;
          error?: string;
        };
        if (!active) return;
        if (!res.ok || !data.ok || !data.brief) {
          setError(data.error || "This brief link could not be found.");
          return;
        }
        setBrief(data.brief);
      } catch {
        if (active) setError("Network error while loading brief.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  async function copyShareUrl() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success("Shareable brief link copied.");
    } catch {
      toast.error("Please copy the URL from your browser bar.");
    }
  }

  function forwardOnWhatsApp() {
    if (!brief) return;
    const msg = `${brief.title} — Prepared by AYMO Digital:\n${window.location.href}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#24262B]">
      <header className="border-b border-[#ECEBE8] bg-white print:hidden">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#85858D] hover:text-[#24262B]"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-[#85BBD6]" />
            AYMO Digital
          </Link>
          {brief && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void copyShareUrl()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#ECEBE8] bg-white px-3 py-1.5 text-xs font-semibold hover:border-[#85BBD6]"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? "Copied" : "Copy Link"}
              </button>
              <button
                type="button"
                onClick={forwardOnWhatsApp}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1EB958]"
              >
                <MessageCircle className="h-3.5 w-3.5" />
                Forward
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#ECEBE8] bg-white px-3 py-1.5 text-xs font-semibold hover:border-[#85BBD6]"
              >
                <Printer className="h-3.5 w-3.5" />
                PDF
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        {loading ? (
          <div className="grid min-h-[300px] place-items-center rounded-2xl border border-[#ECEBE8] bg-white">
            <Loader2 className="h-6 w-6 animate-spin text-[#85BBD6]" />
          </div>
        ) : error || !brief ? (
          <div className="rounded-2xl border border-[#ECEBE8] bg-white p-10 text-center">
            <h1 className="font-heading text-xl font-bold text-[#24262B]">Brief unavailable</h1>
            <p className="mt-2 text-sm text-[#85858D]">{error}</p>
            <div className="mt-6 flex justify-center gap-2">
              <Link
                to="/free-audit"
                className="rounded-xl bg-[#24262B] px-5 py-2 text-xs font-semibold text-white"
              >
                Run Free Audit
              </Link>
              <Link
                to="/scope"
                className="rounded-xl border border-[#ECEBE8] px-5 py-2 text-xs font-semibold text-[#24262B]"
              >
                Build Project Scope
              </Link>
            </div>
          </div>
        ) : (
          <article className="space-y-6 rounded-2xl border border-[#ECEBE8] bg-white p-6 shadow-xs sm:p-10">
            <div className="border-b border-[#ECEBE8] pb-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-widest text-[#85858D]">
                <span>Boardroom Brief · {brief.kind}</span>
                <span>{new Date(brief.createdAt).toLocaleDateString()}</span>
              </div>
              <h1 className="mt-2 font-heading text-2xl font-bold tracking-tight text-[#24262B] sm:text-3xl">
                {brief.title}
              </h1>
              <p className="mt-1 text-xs text-[#85858D]">
                Prepared for <strong className="text-[#24262B]">{brief.preparedFor}</strong> by
                AYMO Digital (Pakistan HQ · Serving PK, UK &amp; US)
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#24262B]/85">{brief.summary}</p>
            </div>

            {brief.kind === "audit" && <AuditBriefBody report={brief.payload as unknown as LiveAuditReport} />}
            {brief.kind === "compare" && <CompareBriefBody card={brief.payload as unknown as CompetitorBattlecard} />}
            {brief.kind === "scope" && <ScopeBriefBody scope={brief.payload as unknown as ScopeEstimateResult} />}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#ECEBE8] pt-6 print:hidden">
              <div className="flex items-center gap-2 text-xs text-[#638D79]">
                <ShieldCheck className="h-4 w-4" />
                <span>Day-1 ownership · Milestone billing · Kill-Switch exit</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/portal-demo"
                  className="rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] px-4 py-2 text-xs font-semibold text-[#24262B] hover:border-[#85BBD6]"
                >
                  Inspect Portal Demo
                </Link>
                <Link
                  to="/book"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#24262B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#24262B]/90"
                >
                  <Calendar className="h-3.5 w-3.5" />
                  Book Review Call
                </Link>
              </div>
            </div>
          </article>
        )}
      </main>
    </div>
  );
}

function AuditBriefBody({ report }: { report: LiveAuditReport }) {
  if (!report || !Array.isArray(report.categories)) return null;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="col-span-2 rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] p-4 sm:col-span-1">
          <p className="text-[10px] font-semibold uppercase text-[#85858D]">Overall</p>
          <p className="mt-1 font-heading text-3xl font-bold text-[#24262B]">
            {report.overallScore}
          </p>
          <p className="text-[11px] text-[#85858D]">Grade {report.grade}</p>
        </div>
        {report.categories.map((c) => (
          <div key={c.key} className="rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] p-4">
            <p className="text-[10px] font-semibold uppercase text-[#85858D]">{c.label}</p>
            <p className="mt-1 font-heading text-2xl font-bold text-[#24262B]">{c.score}/100</p>
          </div>
        ))}
      </div>

      <div className="space-y-2.5">
        <h2 className="font-heading text-base font-bold text-[#24262B]">Diagnostic Checklist</h2>
        <div className="divide-y divide-[#ECEBE8] rounded-xl border border-[#ECEBE8]">
          {(report.checks ?? []).map((chk) => (
            <div key={chk.id} className="flex items-start gap-3 p-3.5 text-xs">
              {chk.passed ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#638D79]" />
              ) : (
                <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
              )}
              <div>
                <p className="font-semibold text-[#24262B]">{chk.label}</p>
                <p className="mt-0.5 text-[#85858D]">{chk.passed ? chk.detail : chk.fix}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function CompareBriefBody({ card }: { card: CompetitorBattlecard }) {
  if (!card?.yours || !card?.competitor) return null;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-[#85BBD6]/50 bg-[#E5F3FA]/50 p-5">
          <p className="text-[10px] font-semibold uppercase text-[#2D6E92]">Your Website</p>
          <p className="mt-1 truncate font-heading text-base font-bold text-[#24262B]">
            {card.yours.hostname}
          </p>
          <p className="mt-2 font-heading text-4xl font-bold text-[#24262B]">
            {card.yours.overallScore}/100
          </p>
        </div>
        <div className="rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] p-5">
          <p className="text-[10px] font-semibold uppercase text-[#85858D]">Competitor</p>
          <p className="mt-1 truncate font-heading text-base font-bold text-[#24262B]">
            {card.competitor.hostname}
          </p>
          <p className="mt-2 font-heading text-4xl font-bold text-[#24262B]">
            {card.competitor.overallScore}/100
          </p>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#ECEBE8] text-[11px] font-semibold uppercase text-[#85858D]">
              <th className="py-2.5 pr-4">Category</th>
              <th className="py-2.5 pr-4">Yours</th>
              <th className="py-2.5 pr-4">Competitor</th>
              <th className="py-2.5 text-right">Gap</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#ECEBE8]">
            {(card.categoryDiffs ?? []).map((d) => (
              <tr key={d.key}>
                <td className="py-3 pr-4 font-semibold text-[#24262B]">{d.label}</td>
                <td className="py-3 pr-4 font-mono">{d.yours}/100</td>
                <td className="py-3 pr-4 font-mono text-[#85858D]">{d.competitor}/100</td>
                <td
                  className={`py-3 text-right font-mono font-bold ${
                    d.delta > 0 ? "text-[#638D79]" : d.delta < 0 ? "text-rose-600" : "text-[#85858D]"
                  }`}
                >
                  {d.delta > 0 ? `+${d.delta}` : d.delta}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {Array.isArray(card.gapsToClose) && card.gapsToClose.length > 0 && (
        <div className="space-y-2">
          <h2 className="font-heading text-base font-bold text-[#24262B]">Priority Gaps to Close</h2>
          <ul className="space-y-2 rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] p-4 text-xs">
            {card.gapsToClose.map((g) => (
              <li key={g.label}>
                <strong className="text-[#24262B]">{g.label}:</strong>{" "}
                <span className="text-[#85858D]">{g.fix}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function ScopeBriefBody({ scope }: { scope: ScopeEstimateResult }) {
  if (!scope?.goal || !Array.isArray(scope.milestones)) return null;
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] p-4">
          <p className="text-[10px] font-semibold uppercase text-[#85858D]">Investment Range</p>
          <p className="mt-1 font-heading text-xl font-bold text-[#24262B]">
            {formatTrackMoney(scope.lowEstimate, scope.currency)} –{" "}
            {formatTrackMoney(scope.highEstimate, scope.currency)}
          </p>
        </div>
        <div className="rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] p-4">
          <p className="text-[10px] font-semibold uppercase text-[#85858D]">Estimated Timeline</p>
          <p className="mt-1 font-heading text-xl font-bold text-[#24262B]">
            {scope.totalWeeks} Weeks ({scope.timeline})
          </p>
        </div>
        <div className="rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] p-4">
          <p className="text-[10px] font-semibold uppercase text-[#85858D]">Primary Track</p>
          <p className="mt-1 font-heading text-xl font-bold text-[#24262B]">
            {scope.track === "pk" ? "Pakistan (PKR)" : "UK / US (GBP)"}
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <h2 className="font-heading text-base font-bold text-[#24262B]">
          Week-by-Week Delivery Roadmap
        </h2>
        <div className="space-y-3">
          {scope.milestones.map((m) => (
            <div key={m.phase} className="rounded-xl border border-[#ECEBE8] p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-heading text-sm font-bold text-[#24262B]">
                  {m.phase}: {m.title}
                </p>
                <span className="font-mono text-[11px] font-semibold text-[#2D6E92]">
                  {m.weekLabel} · {m.paymentPct}%
                </span>
              </div>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-xs text-[#85858D]">
                {m.items.map((it) => (
                  <li key={it}>{it}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
