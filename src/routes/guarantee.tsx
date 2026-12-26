import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  KeyRound,
  Lock,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import {
  DAY_ONE_OWNERSHIP_ASSETS,
  GUARANTEE_SPECIMENS,
  type MarketTrack,
} from "@/lib/batch1-data";

export const Route = createFileRoute("/guarantee")({
  head: () => {
    const title = "Zero Lock-In & Kill-Switch Guarantee | AYMO Digital";
    const description =
      "Inspect our read-only agreement terms before booking a call: Day-1 code & domain ownership, milestone-only billing, kill-switch exit clause, and written response SLA.";
    const canonical = buildAbsoluteUrl("/guarantee");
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
  component: GuaranteePage,
});

function GuaranteePage() {
  const [track, setTrack] = useState<MarketTrack>("pk");
  const [activeClauseId, setActiveClauseId] = useState<string>("msa");
  const [selectedAssetId, setSelectedAssetId] = useState<string>("github");
  const [copied, setCopied] = useState(false);

  const specimens = GUARANTEE_SPECIMENS[track];
  const activeClause = specimens.find((c) => c.id === activeClauseId) ?? specimens[0]!;
  const activeAsset =
    DAY_ONE_OWNERSHIP_ASSETS.find((a) => a.id === selectedAssetId) ?? DAY_ONE_OWNERSHIP_ASSETS[0]!;

  async function copySpecimenSummary() {
    const text = [
      `AYMO DIGITAL — ${activeClause.heading}`,
      activeClause.summary,
      "",
      ...activeClause.clauses.map((c) => `${c.title}\n${c.body}`),
      "",
      `Source: ${buildAbsoluteUrl("/guarantee")}`,
    ].join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast.success("Clause summary copied.");
    } catch {
      toast.error("Unable to copy automatically.");
    }
  }

  const jsonLd = [
    buildWebPageSchema({
      path: "/guarantee",
      title: "Zero Lock-In & Kill-Switch Guarantee | AYMO Digital",
      description:
        "Day-1 client ownership, milestone-only billing, kill-switch exit protection, and response SLA specimen.",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Ownership & Guarantee", path: "/guarantee" },
    ]),
  ];

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#24262B]">
      <JsonLd data={jsonLd} />

      {/* Quiet Editorial Header */}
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
              Client Protection &amp; SLA Specimen
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/portal-demo"
              className="hidden rounded-xl border border-[#ECEBE8] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#24262B] hover:border-[#85BBD6] sm:inline-flex"
            >
              Try Portal Demo
            </Link>
            <Link
              to="/book"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#24262B] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#24262B]/90"
            >
              Book a Call
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        {/* Hero */}
        <section className="max-w-3xl space-y-4">
          <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#638D79]">
            <ShieldCheck className="h-4 w-4" />
            Public Contract Standard · Read Before You Speak With Us
          </p>
          <h1 className="font-heading text-3xl font-bold tracking-tight text-[#24262B] sm:text-4xl lg:text-5xl">
            Zero lock-in. Day-1 ownership. Clean exit anytime.
          </h1>
          <p className="text-base leading-relaxed text-[#85858D]">
            Most agencies keep contracts hidden until after the sales pitch. We publish our core
            client-protection terms upfront — built from our Pakistan engineering HQ for both local
            Pakistani businesses and UK/US partners.
          </p>
        </section>

        {/* 4 Non-Negotiable Standards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: KeyRound,
              title: "Day-1 Ownership",
              body: "Code repo, domain, hosting, pixels & ad accounts sit in your name from commit #1.",
            },
            {
              icon: FileText,
              title: "Milestone Billing",
              body: "Never pay 100% upfront. Every stage releases only after staging verification.",
            },
            {
              icon: Lock,
              title: "Kill-Switch Exit",
              body: "Stop after any milestone with zero penalty fees. Keep 100% of completed assets.",
            },
            {
              icon: Clock,
              title: "Written SLA",
              body: "Same-day portal replies plus a structured Friday report every single week.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-[#ECEBE8] bg-white p-6 shadow-xs"
            >
              <div className="mb-4 grid h-10 w-10 place-items-center rounded-xl bg-[#E5F3FA] text-[#2D6E92]">
                <item.icon className="h-5 w-5" />
              </div>
              <h2 className="font-heading text-base font-bold text-[#24262B]">{item.title}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#85858D]">{item.body}</p>
            </div>
          ))}
        </section>

        {/* Interactive Read-Only Agreement Specimen */}
        <section className="rounded-2xl border border-[#ECEBE8] bg-white p-6 shadow-xs sm:p-8">
          <div className="flex flex-col gap-4 border-b border-[#ECEBE8] pb-6 md:flex-row md:items-center md:justify-between">
            <div>
              <h2 className="font-heading text-xl font-bold text-[#24262B]">
                Read-Only Agreement &amp; SLA Specimen
              </h2>
              <p className="mt-1 text-xs text-[#85858D]">
                Switch between Pakistan (PKR) and UK/US (GBP/USD) terms — markets stay cleanly
                separated.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] p-0.5">
                {(
                  [
                    { id: "pk", label: "Pakistan (PKR)" },
                    { id: "intl", label: "UK / US (GBP / USD)" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setTrack(item.id)}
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
          </div>

          <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-4">
            {/* Clause Selector */}
            <div className="flex flex-row gap-2 overflow-x-auto pb-1 lg:flex-col lg:pb-0">
              {specimens.map((c) => {
                const active = c.id === activeClause.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setActiveClauseId(c.id)}
                    className={`shrink-0 rounded-xl border px-4 py-3 text-left text-xs font-semibold transition-all lg:w-full ${
                      active
                        ? "border-[#85BBD6]/50 bg-[#E5F3FA] text-[#24262B]"
                        : "border-[#ECEBE8] bg-[#FAFAF8] text-[#85858D] hover:text-[#24262B]"
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>

            {/* Clause Document Body */}
            <div className="space-y-5 rounded-2xl border border-[#ECEBE8] bg-[#FAFAF8]/70 p-6 lg:col-span-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-[#85858D]">
                    {track === "pk" ? "AYMO-STD-PK-2026" : "AYMO-STD-INTL-2026"}
                  </p>
                  <h3 className="mt-1 font-heading text-lg font-bold text-[#24262B]">
                    {activeClause.heading}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-[#85858D]">
                    {activeClause.summary}
                  </p>
                </div>

                <div className="flex items-center gap-2 print:hidden">
                  <button
                    type="button"
                    onClick={() => void copySpecimenSummary()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#ECEBE8] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#24262B] hover:border-[#85BBD6]"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[#ECEBE8] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#24262B] hover:border-[#85BBD6]"
                  >
                    <Printer className="h-3.5 w-3.5" />
                    Print PDF
                  </button>
                </div>
              </div>

              <div className="space-y-4 border-t border-[#ECEBE8] pt-5">
                {activeClause.clauses.map((sub) => (
                  <div key={sub.title} className="space-y-1">
                    <h4 className="text-sm font-bold text-[#24262B]">{sub.title}</h4>
                    <p className="text-xs leading-relaxed text-[#85858D]">{sub.body}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Interactive Day-1 Asset Ownership Explorer */}
        <section className="rounded-2xl border border-[#ECEBE8] bg-white p-6 shadow-xs sm:p-8">
          <div className="mb-6">
            <h2 className="font-heading text-xl font-bold text-[#24262B]">
              Day-1 Asset Ownership Checklist
            </h2>
            <p className="mt-1 text-xs text-[#85858D]">
              Select any asset to verify who holds root access and how exit protection works.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-5">
            <div className="space-y-2 lg:col-span-2">
              {DAY_ONE_OWNERSHIP_ASSETS.map((item) => {
                const active = item.id === activeAsset.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedAssetId(item.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-xs font-semibold transition-all ${
                      active
                        ? "border-[#85BBD6]/50 bg-[#E5F3FA] text-[#24262B]"
                        : "border-[#ECEBE8] bg-[#FAFAF8] text-[#85858D] hover:text-[#24262B]"
                    }`}
                  >
                    <span>{item.asset}</span>
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${active ? "text-[#638D79]" : "text-[#D1D5DB]"}`}
                    />
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-[#ECEBE8] bg-[#FAFAF8] p-6 lg:col-span-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#638D79]">
                Verified Client-Owned Asset
              </p>
              <h3 className="mt-1 font-heading text-lg font-bold text-[#24262B]">
                {activeAsset.asset}
              </h3>

              <dl className="mt-5 space-y-4 text-xs">
                <div>
                  <dt className="font-semibold text-[#24262B]">Root Owner From Day 1</dt>
                  <dd className="mt-1 text-[#85858D]">{activeAsset.ownerFromDay1}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#24262B]">How You Verify Independently</dt>
                  <dd className="mt-1 text-[#85858D]">{activeAsset.howYouVerify}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-[#24262B]">Exit / Transfer Protection</dt>
                  <dd className="mt-1 text-[#638D79] font-medium">{activeAsset.transferRisk}</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        {/* Quiet HQ Transparency & Closing CTA */}
        <section className="flex flex-col justify-between gap-6 rounded-2xl border border-[#ECEBE8] bg-white p-8 shadow-xs md:flex-row md:items-center">
          <div className="max-w-xl space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#85858D]">
              Pakistan HQ · Direct Founder Accountability
            </p>
            <h2 className="font-heading text-xl font-bold text-[#24262B]">
              Transparent engineering built in Pakistan for serious brands.
            </h2>
            <p className="text-xs leading-relaxed text-[#85858D]">
              We operate proudly from Pakistan with dedicated local support (PKT) and structured
              live overlap hours for UK, EU, and US founders.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link
              to="/portal-demo"
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] px-4 py-2.5 text-xs font-semibold text-[#24262B] hover:border-[#85BBD6]"
            >
              Try Portal Demo
            </Link>
            <Link
              to="/book"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#24262B] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#24262B]/90"
            >
              <Calendar className="h-3.5 w-3.5" />
              Book 30-Min Call
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
