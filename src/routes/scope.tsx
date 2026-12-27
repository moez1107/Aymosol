import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Loader2,
  Share2,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import { formatTrackMoney, type MarketTrack } from "@/lib/batch1-data";
import {
  calculateProjectScope,
  SCOPE_FEATURES,
  SCOPE_GOALS,
  type ScopeGoalId,
  type ScopeTimelineId,
} from "@/lib/batch2-helpers";
import { saveJourneyItem } from "@/lib/continuity";

export const Route = createFileRoute("/scope")({
  head: () => {
    const title = "Project Scope & Week-by-Week Roadmap Builder | AYMO";
    const description =
      "Build an honest project scope with realistic investment range, week-by-week delivery milestones, and shareable brief — cleanly separated for Pakistan (PKR) and UK/US (GBP).";
    const canonical = buildAbsoluteUrl("/scope");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: ScopeBuilderPage,
});

function ScopeBuilderPage() {
  const [track, setTrack] = useState<MarketTrack>("pk");
  const [goalId, setGoalId] = useState<ScopeGoalId>("website");
  const [featureIds, setFeatureIds] = useState<string[]>(["seo_schema", "analytics_setup"]);
  const [timeline, setTimeline] = useState<ScopeTimelineId>("standard");
  const [companyName, setCompanyName] = useState("");
  const [sharing, setSharing] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);

  const estimate = useMemo(
    () =>
      calculateProjectScope({
        track,
        goalId,
        featureIds,
        timeline,
      }),
    [track, goalId, featureIds, timeline],
  );

  useEffect(() => {
    saveJourneyItem({
      kind: "scope",
      label: `${estimate.goal.label} (${formatTrackMoney(estimate.lowEstimate, estimate.currency)}–${formatTrackMoney(estimate.highEstimate, estimate.currency)})`,
      href: "/scope",
      summary: `${estimate.totalWeeks} weeks · ${estimate.track === "pk" ? "Pakistan (PKR)" : "UK/US (GBP)"}`,
    });
  }, [estimate]);

  function selectGoal(nextId: ScopeGoalId) {
    setGoalId(nextId);
    const goal = SCOPE_GOALS.find((g) => g.id === nextId);
    if (goal) setFeatureIds([...goal.defaultFeatures]);
    setShareUrl(null);
  }

  function toggleFeature(id: string) {
    setFeatureIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setShareUrl(null);
  }

  async function handleCreateShareableBrief() {
    setSharing(true);
    try {
      const resp = await fetch("/api/briefs", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          kind: "scope",
          title: `${estimate.goal.label} — ${estimate.totalWeeks}-Week Roadmap`,
          preparedFor: companyName.trim() || "Executive Team",
          summary: `Estimated investment ${formatTrackMoney(estimate.lowEstimate, estimate.currency)} – ${formatTrackMoney(estimate.highEstimate, estimate.currency)} over ${estimate.totalWeeks} weeks (${estimate.track === "pk" ? "Pakistan PKR" : "UK/US GBP"} track).`,
          payload: estimate,
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        shareUrl?: string;
        sharePath?: string;
        error?: string;
      };
      if (!resp.ok || !data.ok || !data.shareUrl) {
        toast.error(data.error || "Could not create shareable brief.");
        return;
      }
      setShareUrl(data.shareUrl);
      if (data.sharePath) {
        saveJourneyItem({
          kind: "brief",
          label: `${estimate.goal.label} Brief`,
          href: data.sharePath,
          summary: `${formatTrackMoney(estimate.lowEstimate, estimate.currency)}–${formatTrackMoney(estimate.highEstimate, estimate.currency)}`,
        });
      }
      try {
        await navigator.clipboard.writeText(data.shareUrl);
        toast.success("Boardroom brief link created and copied!");
      } catch {
        toast.success("Boardroom brief link created!");
      }
    } finally {
      setSharing(false);
    }
  }

  const jsonLd = [
    buildWebPageSchema({
      path: "/scope",
      title: "Project Scope & Week-by-Week Roadmap Builder | AYMO",
      description:
        "Interactive scope builder generating realistic investment ranges and milestone roadmaps.",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Project Scope Builder", path: "/scope" },
    ]),
  ];

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#24262B]">
      <JsonLd data={jsonLd} />

      <header className="sticky top-0 z-30 border-b border-[#ECEBE8] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#85858D] hover:text-[#24262B]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#85BBD6]" />
              Back to site
            </Link>
            <span className="hidden h-4 w-px bg-[#ECEBE8] sm:block" />
            <span className="hidden text-xs font-semibold text-[#24262B] sm:inline">
              Interactive Scope &amp; Roadmap Builder
            </span>
          </div>

          <div
            role="group"
            aria-label="Market Track"
            className="inline-flex rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] p-0.5"
          >
            {(
              [
                { id: "pk", label: "Pakistan (PKR)" },
                { id: "intl", label: "UK / US (GBP)" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setTrack(item.id);
                  setShareUrl(null);
                }}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all ${
                  track === item.id
                    ? "bg-white text-[#24262B] shadow-2xs ring-1 ring-[#ECEBE8]"
                    : "text-[#85858D] hover:text-[#24262B]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mb-10 max-w-3xl space-y-2.5">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2D6E92]">
            <Sparkles className="h-3.5 w-3.5" />
            Transparent Planning · Zero Surprise Billing
          </p>
          <h1 className="font-heading text-3xl font-bold tracking-tight text-[#24262B] sm:text-4xl">
            Build your project scope &amp; realistic roadmap.
          </h1>
          <p className="text-sm leading-relaxed text-[#85858D]">
            Stop guessing timelines or waiting days for a sales PDF. Select your primary outcome and
            features to get an honest {track === "pk" ? "PKR" : "GBP"} estimate, week-by-week
            milestones, and a shareable link for your business partner.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* LEFT: Interactive Selections */}
          <div className="space-y-8 lg:col-span-7">
            {/* Step 1: Primary Goal */}
            <section className="space-y-3">
              <h2 className="font-heading text-base font-bold text-[#24262B]">
                1. Primary Business Outcome
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {SCOPE_GOALS.map((g) => {
                  const active = g.id === goalId;
                  return (
                    <button
                      key={g.id}
                      type="button"
                      onClick={() => selectGoal(g.id)}
                      className={`rounded-2xl border p-5 text-left transition-all ${
                        active
                          ? "border-[#85BBD6] bg-[#E5F3FA]/50 shadow-xs"
                          : "border-[#ECEBE8] bg-white hover:border-[#85BBD6]/50"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-heading text-sm font-bold text-[#24262B]">
                          {g.label}
                        </h3>
                        {active && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#2D6E92]" />}
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-[#85858D]">
                        {g.subtitle}
                      </p>
                      <p className="mt-3 font-mono text-[11px] font-semibold text-[#24262B]">
                        From{" "}
                        {formatTrackMoney(
                          track === "pk" ? g.basePkPrice : g.baseIntlPrice,
                          estimate.currency,
                        )}{" "}
                        · {g.baseWeeks}w base
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 2: Optional Modules */}
            <section className="space-y-3">
              <h2 className="font-heading text-base font-bold text-[#24262B]">
                2. Capabilities &amp; Systems to Include
              </h2>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {SCOPE_FEATURES.map((feat) => {
                  const selected = featureIds.includes(feat.id);
                  return (
                    <button
                      key={feat.id}
                      type="button"
                      onClick={() => toggleFeature(feat.id)}
                      className={`flex items-start gap-3 rounded-xl border p-4 text-left transition-all ${
                        selected
                          ? "border-[#85BBD6] bg-white shadow-xs"
                          : "border-[#ECEBE8] bg-white/70 hover:bg-white"
                      }`}
                    >
                      <span
                        className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border ${
                          selected
                            ? "border-[#24262B] bg-[#24262B] text-white"
                            : "border-[#D1D5DB] bg-white"
                        }`}
                      >
                        {selected && <Check className="h-3 w-3" />}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#24262B]">{feat.label}</p>
                        <p className="mt-0.5 text-[11px] leading-relaxed text-[#85858D]">
                          {feat.description}
                        </p>
                        <p className="mt-1.5 font-mono text-[10px] font-semibold text-[#638D79]">
                          +{formatTrackMoney(track === "pk" ? feat.pkPrice : feat.intlPrice, estimate.currency)}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Step 3: Timeline */}
            <section className="space-y-3">
              <h2 className="font-heading text-base font-bold text-[#24262B]">
                3. Delivery Pace
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    {
                      id: "standard",
                      title: "Standard Pace",
                      desc: "Balanced sprint cadence with weekly Friday portal reviews.",
                    },
                    {
                      id: "accelerated",
                      title: "Accelerated Sprint (+20%)",
                      desc: "Dedicated parallel engineering slot for faster launch dates.",
                    },
                  ] as const
                ).map((item) => {
                  const active = timeline === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setTimeline(item.id);
                        setShareUrl(null);
                      }}
                      className={`rounded-xl border p-4 text-left transition-all ${
                        active
                          ? "border-[#85BBD6] bg-[#E5F3FA]/45"
                          : "border-[#ECEBE8] bg-white hover:border-[#85BBD6]/50"
                      }`}
                    >
                      <p className="text-xs font-bold text-[#24262B]">{item.title}</p>
                      <p className="mt-1 text-[11px] text-[#85858D]">{item.desc}</p>
                    </button>
                  );
                })}
              </div>
            </section>
          </div>

          {/* RIGHT: Sticky Roadmap & Shareable Brief */}
          <aside className="lg:col-span-5">
            <div className="sticky top-20 space-y-5 rounded-2xl border border-[#ECEBE8] bg-white p-6 shadow-xs">
              <div className="border-b border-[#ECEBE8] pb-5">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-[#85858D]">
                  {track === "pk" ? "Pakistan Track · PKR" : "International Track · GBP"}
                </p>
                <p className="mt-2 font-heading text-3xl font-bold text-[#24262B]">
                  {formatTrackMoney(estimate.lowEstimate, estimate.currency)} –{" "}
                  {formatTrackMoney(estimate.highEstimate, estimate.currency)}
                </p>
                <p className="mt-1 text-xs text-[#85858D]">
                  Estimated delivery: <strong className="text-[#24262B]">{estimate.totalWeeks} weeks</strong> ·
                  billed strictly per milestone
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="font-heading text-sm font-bold text-[#24262B]">
                  Week-by-Week Delivery Roadmap
                </h3>
                {estimate.milestones.map((m) => (
                  <div key={m.phase} className="rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] p-3.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-[#24262B]">
                        {m.phase}: {m.title}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] font-semibold text-[#2D6E92]">
                        {m.weekLabel} · {m.paymentPct}%
                      </span>
                    </div>
                    <ul className="mt-2 space-y-1 text-[11px] text-[#85858D]">
                      {m.items.map((it) => (
                        <li key={it} className="flex items-start gap-1.5">
                          <Check className="mt-0.5 h-3 w-3 shrink-0 text-[#638D79]" />
                          <span>{it}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="space-y-2.5 border-t border-[#ECEBE8] pt-5">
                <label className="block text-[11px] font-semibold text-[#85858D]">
                  Prepared For (Company / Partner Name — optional)
                </label>
                <input
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Margalla Care / Northgate UK"
                  className="w-full rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] px-3.5 py-2 text-xs outline-none focus:border-[#85BBD6]"
                />
                <button
                  type="button"
                  onClick={() => void handleCreateShareableBrief()}
                  disabled={sharing}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] px-4 py-2.5 text-xs font-semibold text-[#24262B] hover:border-[#85BBD6] disabled:opacity-60"
                >
                  {sharing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Share2 className="h-3.5 w-3.5 text-[#2D6E92]" />
                  )}
                  Generate Shareable Boardroom Brief
                </button>
                {shareUrl && (
                  <p className="truncate rounded-lg bg-emerald-50 px-3 py-2 text-[11px] font-medium text-emerald-700">
                    Ready:{" "}
                    <a href={shareUrl} className="underline">
                      {shareUrl}
                    </a>
                  </p>
                )}
                <Link
                  to="/book"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#24262B] px-4 py-3 text-xs font-semibold text-white hover:bg-[#24262B]/90"
                >
                  <Calendar className="h-4 w-4" />
                  Lock Strategy Call for This Scope
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
                <p className="flex items-center justify-center gap-1.5 pt-1 text-[11px] text-[#638D79]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <Link to="/guarantee" className="hover:underline">
                    Protected by Day-1 ownership &amp; Kill-Switch clause
                  </Link>
                </p>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
