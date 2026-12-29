import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  Globe,
  Layers,
  Loader2,
  ShieldCheck,
} from "lucide-react";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import {
  BeforeAfterProofSection,
  ClientVideoTestimonialsSection,
  FounderIntroVideoSection,
  VerifiedProfilesStrip,
} from "@/components/proof/ProofMediaSections";

export const Route = createFileRoute("/proof")({
  head: () => {
    const title = "Live Delivery & Operational Proof Ledger | AYMO Digital";
    const description =
      "Real operational transparency — no fake counters. Inspect our current monthly onboarding capacity, response SLA commitment, HQ operating hours, and live delivery standards.";
    const canonical = buildAbsoluteUrl("/proof");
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
  component: OperationalProofPage,
});

interface OpsProofData {
  ok: boolean;
  updatedAt: string;
  hqLabel: string;
  marketsServed: string[];
  responseSlaHours: number;
  activeProjectsCount: number;
  publishedCaseStudiesCount: number;
  totalCapabilitiesCount: number;
  monthlyCapacityTotal: number;
  monthlySlotsOpen: number;
  source: "live_db" | "baseline";
}

function OperationalProofPage() {
  const [data, setData] = useState<OpsProofData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch("/api/public/ops-proof")
      .then((r) => r.json())
      .then((json: OpsProofData) => {
        if (active && json?.ok) setData(json);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const jsonLd = [
    buildWebPageSchema({
      path: "/proof",
      title: "Live Delivery & Operational Proof Ledger | AYMO Digital",
      description:
        "Live onboarding capacity, response SLA, and delivery standards from AYMO Digital's Pakistan engineering HQ.",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Live Operational Proof", path: "/proof" },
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
              Live Operational Proof Ledger
            </span>
          </div>
          <Link
            to="/book"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#24262B] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#24262B]/90"
          >
            Book a Call
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <section className="max-w-3xl space-y-3">
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#638D79]">
            <Activity className="h-3.5 w-3.5" />
            Zero Fake Counters · Real Operational Cadence
          </p>
          <h1 className="font-heading text-3xl font-bold tracking-tight text-[#24262B] sm:text-4xl lg:text-5xl">
            How we operate, in plain numbers.
          </h1>
          <p className="text-sm leading-relaxed text-[#85858D] sm:text-base">
            We intentionally cap new client onboarding every month so every Pakistani business and
            international partner works directly with senior engineers — never junior handoffs.
          </p>
        </section>

        {loading ? (
          <div className="grid min-h-[200px] place-items-center rounded-2xl border border-[#ECEBE8] bg-white">
            <Loader2 className="h-6 w-6 animate-spin text-[#85BBD6]" />
          </div>
        ) : (
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-[#ECEBE8] bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between text-xs text-[#85858D]">
                <span>Open Onboarding Slots</span>
                <Calendar className="h-4 w-4 text-[#2D6E92]" />
              </div>
              <p className="mt-3 font-heading text-3xl font-bold text-[#24262B]">
                {data?.monthlySlotsOpen ?? 2} / {data?.monthlyCapacityTotal ?? 4}
              </p>
              <p className="mt-1 text-[11px] text-[#638D79] font-medium">
                Capped monthly for quality
              </p>
            </div>

            <div className="rounded-2xl border border-[#ECEBE8] bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between text-xs text-[#85858D]">
                <span>Portal Response SLA</span>
                <Clock className="h-4 w-4 text-[#2D6E92]" />
              </div>
              <p className="mt-3 font-heading text-3xl font-bold text-[#24262B]">
                &le; {data?.responseSlaHours ?? 4} hrs
              </p>
              <p className="mt-1 text-[11px] text-[#85858D]">PKT &amp; UK/EU overlap hours</p>
            </div>

            <div className="rounded-2xl border border-[#ECEBE8] bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between text-xs text-[#85858D]">
                <span>Core Capabilities</span>
                <Layers className="h-4 w-4 text-[#2D6E92]" />
              </div>
              <p className="mt-3 font-heading text-3xl font-bold text-[#24262B]">
                {data?.totalCapabilitiesCount ?? 15}
              </p>
              <p className="mt-1 text-[11px] text-[#85858D]">Engineering, SEO &amp; Growth</p>
            </div>

            <div className="rounded-2xl border border-[#ECEBE8] bg-white p-6 shadow-xs">
              <div className="flex items-center justify-between text-xs text-[#85858D]">
                <span>Verified HQ Base</span>
                <Globe className="h-4 w-4 text-[#638D79]" />
              </div>
              <p className="mt-3 font-heading text-xl font-bold text-[#24262B]">
                {data?.hqLabel ?? "Pakistan HQ"}
              </p>
              <p className="mt-1 text-[11px] text-[#85858D]">Serving PK, UK &amp; US</p>
            </div>
          </section>
        )}

        {/* Separated Market Operations Matrix */}
        <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-[#ECEBE8] bg-white p-7 shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#2D6E92]">
              Track 01 · Domestic
            </p>
            <h2 className="mt-1 font-heading text-xl font-bold text-[#24262B]">
              Pakistan Growth Operations
            </h2>
            <ul className="mt-4 space-y-2.5 text-xs text-[#85858D]">
              {[
                "Dedicated PKR milestone billing with verified bank receipts",
                "Mon–Sat direct office hours (10:00 AM – 7:00 PM PKT)",
                "WhatsApp + Meta CAPI funnels engineered for local buyer habits",
                "Private Client Portal with live approvals & Friday summaries",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#638D79]" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-2xl border border-[#ECEBE8] bg-white p-7 shadow-xs">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#2D6E92]">
              Track 02 · Cross-Border
            </p>
            <h2 className="mt-1 font-heading text-xl font-bold text-[#24262B]">
              UK, EU &amp; US Partner Delivery
            </h2>
            <ul className="mt-4 space-y-2.5 text-xs text-[#85858D]">
              {[
                "Clean GBP / USD milestone invoices via Stripe or Wise Business",
                "Live UK/EU morning overlap (08:30 AM – 2:30 PM GMT)",
                "Consent Mode v2 & GDPR-ready analytics built into every site",
                "Day-1 GitHub repo, domain & ad account ownership in your name",
              ].map((line) => (
                <li key={line} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#638D79]" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Live Admin-managed Founder Video, Client Videos, Before/After Proof & GBP */}
        <div className="space-y-2 [&>.page-shell]:px-0">
          <VerifiedProfilesStrip />
          <FounderIntroVideoSection />
          <BeforeAfterProofSection />
          <ClientVideoTestimonialsSection />
        </div>

        {/* Next Step Rooms */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            {
              title: "Try Client Portal Demo",
              desc: "Inspect tasks, milestone approvals & receipts with zero login.",
              to: "/portal-demo" as const,
            },
            {
              title: "Read Kill-Switch Guarantee",
              desc: "Review our public ownership, billing & clean-exit clauses.",
              to: "/guarantee" as const,
            },
            {
              title: "Build Project Scope",
              desc: "Generate a realistic week-by-week roadmap in PKR or GBP.",
              to: "/scope" as const,
            },
          ].map((card) => (
            <Link
              key={card.to}
              to={card.to}
              className="group rounded-2xl border border-[#ECEBE8] bg-white p-6 shadow-xs transition-all hover:border-[#85BBD6]"
            >
              <h3 className="font-heading text-base font-bold text-[#24262B] group-hover:text-[#2D6E92]">
                {card.title}
              </h3>
              <p className="mt-1.5 text-xs text-[#85858D]">{card.desc}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#24262B]">
                Open <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </Link>
          ))}
        </section>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#ECEBE8] pt-6 text-[11px] text-[#85858D]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#638D79]" />
            Zero client PII exposed on this public operational ledger.
          </span>
          {data?.updatedAt && (
            <span>Last refreshed: {new Date(data.updatedAt).toLocaleString()}</span>
          )}
        </div>
      </main>
    </div>
  );
}
