import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  Gauge,
  Globe,
  Loader2,
  Mail,
  MessageCircle,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import { getStoredAttribution, getStoredReferralCode } from "@/lib/attribution";
import { useBrandSettings } from "@/lib/seo-store";
import type { LiveAuditReport } from "@/lib/free-audit-helpers";

export const Route = createFileRoute("/free-audit")({
  head: () => ({
    meta: [
      { title: "Free Website SEO & Speed Audit Tool | AYMO" },
      {
        name: "description",
        content:
          "Scan your website domain instantly for SEO, page speed, meta tags, and mobile UX issues. Get your full action plan sent to Email or WhatsApp.",
      },
      { property: "og:title", content: "Free Website SEO & Speed Audit — AYMO Digital" },
      {
        property: "og:description",
        content:
          "Instant live score across SEO, Speed, Meta Tags, and Mobile UX with actionable fixes.",
      },
    ],
    links: [{ rel: "canonical", href: buildAbsoluteUrl("/free-audit") }],
  }),
  component: FreeAuditPage,
});

function scoreColor(score: number) {
  if (score >= 80) return "text-emerald-700";
  if (score >= 60) return "text-amber-700";
  return "text-rose-700";
}

function barColor(score: number) {
  if (score >= 80) return "bg-emerald-500";
  if (score >= 60) return "bg-amber-500";
  return "bg-rose-500";
}

function FreeAuditPage() {
  const { brand } = useBrandSettings();
  const [domainInput, setDomainInput] = useState("");
  const [scanning, setScanning] = useState(false);
  const [report, setReport] = useState<LiveAuditReport | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  const [leadName, setLeadName] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadPhone, setLeadPhone] = useState("");
  const [leadCompany, setLeadCompany] = useState("");
  const [sendingReport, setSendingReport] = useState(false);
  const [reportSent, setReportSent] = useState(false);

  async function runScan(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = domainInput.trim();
    if (!cleaned) {
      toast.error("Enter your website domain (e.g. yourbrand.com).");
      return;
    }
    setScanning(true);
    setScanError(null);
    setReportSent(false);
    try {
      const resp = await fetch("/api/free-audit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "scan", url: cleaned }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        report?: LiveAuditReport;
        error?: string;
      };
      if (!resp.ok || !data.ok || !data.report) {
        const msg = data.error || "Could not scan that domain.";
        setScanError(msg);
        toast.error(msg);
        return;
      }
      setReport(data.report);
      toast.success(`Scan complete — ${data.report.hostname} scored ${data.report.overallScore}/100`);
    } catch {
      setScanError("Network error running website audit.");
    } finally {
      setScanning(false);
    }
  }

  async function sendFullReport(e: React.FormEvent) {
    e.preventDefault();
    if (!report) return;
    setSendingReport(true);
    try {
      const attribution = getStoredAttribution() ?? undefined;
      const refCode = getStoredReferralCode() ?? undefined;
      const resp = await fetch("/api/free-audit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "send_report",
          name: leadName.trim(),
          email: leadEmail.trim(),
          phone: leadPhone.trim(),
          company: leadCompany.trim(),
          report,
          ...(attribution ? { attribution } : {}),
          ...(refCode ? { refCode } : {}),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        toast.error(data.error || "Could not send full report.");
        return;
      }
      setReportSent(true);
      toast.success("Full audit report emailed! Check your inbox.");
    } finally {
      setSendingReport(false);
    }
  }

  const waClean = (brand.whatsapp_number || "").replace(/\D/g, "");
  const waHref =
    report && waClean
      ? `https://wa.me/${waClean}?text=${encodeURIComponent(
          `Hi Aymo Digital! I just scanned ${report.hostname} (Score: ${report.overallScore}/100, Grade ${report.grade}). Please share the full fix roadmap on WhatsApp.`,
        )}`
      : null;

  const catIcons = {
    seo: Search,
    speed: Gauge,
    meta: Sparkles,
    mobile: Smartphone,
  };

  return (
    <div className="min-h-screen bg-[#faf8f5] text-espresso">
      <JsonLd
        data={buildWebPageSchema({
          path: "/free-audit",
          title: "Free Website SEO & Speed Audit Tool | AYMO",
          description:
            "Scan your website domain instantly for SEO, page speed, meta tags, and mobile UX issues.",
        })}
      />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Free Website Audit", path: "/free-audit" },
        ])}
      />

      {/* Hero Scanner */}
      <section className="mx-auto max-w-5xl px-5 pt-16 pb-10 sm:pt-24">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-espresso/15 bg-white px-3.5 py-1 text-xs font-semibold text-cocoa">
            <ShieldCheck className="h-3.5 w-3.5" /> Free Live Technical Scanner
          </span>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight text-espresso sm:text-5xl">
            Check Your Website SEO &amp; Speed in 10 Seconds
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-espresso/70">
            Enter your domain below to measure real SEO, speed, meta tags, and mobile setup — zero guesswork, real HTML &amp; Core Web Vitals checks.
          </p>
        </div>

        <form
          onSubmit={runScan}
          className="mx-auto mt-8 flex max-w-2xl flex-col gap-3 rounded-2xl border border-espresso/15 bg-white p-2.5 shadow-lg sm:flex-row"
        >
          <div className="flex flex-1 items-center gap-2.5 px-3">
            <Globe className="h-5 w-5 shrink-0 text-espresso/45" />
            <input
              type="text"
              value={domainInput}
              onChange={(e) => setDomainInput(e.target.value)}
              placeholder="yourbrand.com"
              aria-label="Website domain"
              className="w-full bg-transparent py-2.5 text-base font-medium text-espresso outline-none placeholder:text-espresso/35"
            />
          </div>
          <button
            type="submit"
            disabled={scanning}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-espresso px-6 py-3 text-sm font-semibold text-white hover:bg-cocoa disabled:opacity-60 transition-colors"
          >
            {scanning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Scanning…
              </>
            ) : (
              <>
                Run Free Audit <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {scanError && (
          <div className="mx-auto mt-4 max-w-2xl rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {scanError}
          </div>
        )}
      </section>

      {/* Results Section */}
      {report && (
        <section className="mx-auto max-w-5xl px-5 pb-20 space-y-6">
          {/* Score Overview */}
          <div className="grid gap-5 rounded-3xl border border-espresso/12 bg-white p-6 shadow-sm md:grid-cols-3">
            <div className="flex flex-col items-center justify-center rounded-2xl bg-[#faf8f5] p-6 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-espresso/55">
                {report.hostname}
              </p>
              <p className={`mt-2 font-display text-6xl font-black ${scoreColor(report.overallScore)}`}>
                {report.overallScore}
                <span className="text-2xl text-espresso/40">/100</span>
              </p>
              <span className="mt-2 rounded-full bg-espresso px-3 py-0.5 text-xs font-bold text-white">
                Grade {report.grade}
              </span>
              <p className="mt-3 text-xs text-espresso/60">
                Response {(report.responseMs / 1000).toFixed(2)}s · HTML {report.htmlSizeKb} KB
                {report.lcpDisplay ? ` · LCP ${report.lcpDisplay}` : ""}
              </p>
            </div>

            <div className="flex flex-col justify-between md:col-span-2">
              <div>
                <h2 className="font-display text-xl font-bold text-espresso">
                  Executive Summary
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-espresso/75">
                  {report.summary}
                </p>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                {report.categories.map((cat) => {
                  const Icon = catIcons[cat.key];
                  return (
                    <div
                      key={cat.key}
                      className="rounded-2xl border border-espresso/10 bg-[#faf8f5] p-3.5"
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span className="inline-flex items-center gap-1.5 text-espresso">
                          <Icon className="h-3.5 w-3.5 text-cocoa" />
                          {cat.label}
                        </span>
                        <span className={scoreColor(cat.score)}>{cat.score}/100</span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-espresso/10">
                        <div
                          className={`h-full rounded-full ${barColor(cat.score)} transition-all duration-700`}
                          style={{ width: `${cat.score}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            {/* Checks Breakdown */}
            <div className="rounded-3xl border border-espresso/12 bg-white p-6 shadow-sm lg:col-span-2">
              <h2 className="font-display text-lg font-bold text-espresso">
                Detailed Technical Checklist ({report.checks.length} checks)
              </h2>
              <div className="mt-4 space-y-2.5">
                {report.checks.map((chk) => (
                  <div
                    key={chk.id}
                    className={`rounded-2xl border p-3.5 text-sm ${
                      chk.passed
                        ? "border-emerald-200/70 bg-emerald-50/40"
                        : "border-rose-200/80 bg-rose-50/40"
                    }`}
                  >
                    <div className="flex items-start gap-2.5">
                      {chk.passed ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="font-semibold text-espresso">{chk.label}</span>
                          {!chk.passed && (
                            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-700">
                              {chk.severity}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs text-espresso/70">{chk.detail}</p>
                        {!chk.passed && (
                          <p className="mt-1 text-xs font-medium text-indigo-700">
                            Fix: {chk.fix}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Lead Capture — Send Full Report */}
            <div className="space-y-4">
              <div className="rounded-3xl border border-espresso/15 bg-espresso p-6 text-white shadow-lg">
                <h3 className="font-display text-lg font-bold">
                  Get Full PDF-Ready Report
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-white/75">
                  Send this full checklist &amp; prioritized fix plan to your inbox or WhatsApp.
                </p>

                {reportSent ? (
                  <div className="mt-5 space-y-3 rounded-2xl bg-white/10 p-4 text-xs">
                    <div className="flex items-center gap-2 font-semibold text-emerald-300">
                      <CheckCircle2 className="h-4 w-4" /> Report sent to {leadEmail}
                    </div>
                    <p className="text-white/80">
                      Want our engineers to fix these issues in 7 days? Book a quick walkthrough.
                    </p>
                    <Link
                      to="/book"
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-espresso"
                    >
                      <Calendar className="h-3.5 w-3.5" /> Book Free Strategy Call
                    </Link>
                  </div>
                ) : (
                  <form onSubmit={sendFullReport} className="mt-4 space-y-3">
                    <input
                      required
                      value={leadName}
                      onChange={(e) => setLeadName(e.target.value)}
                      placeholder="Your name *"
                      className="w-full rounded-xl bg-white/10 px-3.5 py-2.5 text-xs text-white placeholder:text-white/50 outline-none ring-1 ring-white/15 focus:ring-white/50"
                    />
                    <input
                      required
                      type="email"
                      value={leadEmail}
                      onChange={(e) => setLeadEmail(e.target.value)}
                      placeholder="Work or personal email *"
                      className="w-full rounded-xl bg-white/10 px-3.5 py-2.5 text-xs text-white placeholder:text-white/50 outline-none ring-1 ring-white/15 focus:ring-white/50"
                    />
                    <input
                      value={leadPhone}
                      onChange={(e) => setLeadPhone(e.target.value)}
                      placeholder="WhatsApp number (optional)"
                      className="w-full rounded-xl bg-white/10 px-3.5 py-2.5 text-xs text-white placeholder:text-white/50 outline-none ring-1 ring-white/15 focus:ring-white/50"
                    />
                    <input
                      value={leadCompany}
                      onChange={(e) => setLeadCompany(e.target.value)}
                      placeholder="Company (optional)"
                      className="w-full rounded-xl bg-white/10 px-3.5 py-2.5 text-xs text-white placeholder:text-white/50 outline-none ring-1 ring-white/15 focus:ring-white/50"
                    />
                    <button
                      type="submit"
                      disabled={sendingReport}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-espresso hover:bg-cream disabled:opacity-60"
                    >
                      {sendingReport ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Mail className="h-3.5 w-3.5" />
                      )}
                      Email My Full Report
                    </button>
                  </form>
                )}

                {waHref && (
                  <a
                    href={waHref}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/20 px-4 py-2.5 text-xs font-bold text-emerald-100 hover:bg-emerald-500/30"
                  >
                    <MessageCircle className="h-3.5 w-3.5" /> Get Report on WhatsApp
                  </a>
                )}
              </div>

              <div className="rounded-2xl border border-espresso/10 bg-white p-5 text-xs text-espresso/70">
                <p className="font-bold text-espresso">Want projected ad &amp; SEO revenue?</p>
                <p className="mt-1">Try our multi-currency ROI Calculator after reviewing your score.</p>
                <Link
                  to="/roi-calculator"
                  className="mt-3 inline-flex items-center gap-1 font-bold text-cocoa hover:underline"
                >
                  Open ROI Calculator <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
