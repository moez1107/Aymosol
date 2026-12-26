import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState, type FormEvent } from "react";
import {
  ArrowRight,
  Calculator,
  CheckCircle2,
  Loader2,
  Send,
  TrendingUp,
} from "lucide-react";
import { toast } from "sonner";
import { PageHero, SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import {
  CURRENCY_RATES_FROM_USD,
  ROI_CHANNELS,
  ROI_INDUSTRIES,
  calculateRoiEstimate,
  formatRoiMoney,
  type RoiChannelMix,
  type RoiCurrency,
} from "@/lib/roi-calculator";
import { supabase } from "@/integrations/supabase/legacy-client";
import { appendAttributionNote, getStoredAttribution } from "@/lib/attribution";
import { ANALYTICS_EVENTS } from "@/lib/analytics-config";
import { track } from "@/lib/track";
import { trackMetaLead } from "@/lib/meta-pixel/events";

export const Route = createFileRoute("/roi-calculator")({
  head: () => {
    const title = "Interactive ROI & Growth Calculator | AYMO DIGITAL";
    const description =
      "Estimate your monthly clicks, qualified leads, new customers, projected revenue, and ROAS across Meta Ads, Google Ads, SEO, and full-stack growth.";
    const canonical = buildAbsoluteUrl("/roi-calculator");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: RoiCalculatorPage,
});

function RoiCalculatorPage() {
  const [industryId, setIndustryId] = useState("ecommerce");
  const [currency, setCurrency] = useState<RoiCurrency>("USD");
  const [monthlyBudget, setMonthlyBudget] = useState(CURRENCY_RATES_FROM_USD.USD.defaultBudget);
  const [dealValue, setDealValue] = useState(85);
  const [channelMix, setChannelMix] = useState<RoiChannelMix>("full_stack");
  const [customCloseRate, setCustomCloseRate] = useState<string>("");

  // Lead report capture state
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const fx = CURRENCY_RATES_FROM_USD[currency];

  const handleCurrencyChange = (nextCurrency: RoiCurrency) => {
    setCurrency(nextCurrency);
    const nextFx = CURRENCY_RATES_FROM_USD[nextCurrency];
    const industry = ROI_INDUSTRIES.find((i) => i.id === industryId) ?? ROI_INDUSTRIES[0]!;
    setMonthlyBudget(nextFx.defaultBudget);
    setDealValue(Math.round(industry.defaultDealValueUsd * nextFx.perUsd));
  };

  const handleIndustryChange = (nextId: string) => {
    setIndustryId(nextId);
    const industry = ROI_INDUSTRIES.find((i) => i.id === nextId) ?? ROI_INDUSTRIES[0]!;
    setDealValue(Math.round(industry.defaultDealValueUsd * fx.perUsd));
    setCustomCloseRate("");
  };

  const result = useMemo(
    () =>
      calculateRoiEstimate({
        industryId,
        currency,
        monthlyBudget,
        dealValue,
        channelMix,
        closeRateOverridePct: customCloseRate ? Number(customCloseRate) : undefined,
      }),
    [industryId, currency, monthlyBudget, dealValue, channelMix, customCloseRate],
  );

  const maxMonthlyRev = Math.max(1, ...result.sixMonthProjection.map((p) => p.revenue));

  const handleReportSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    setSubmitting(true);
    try {
      const attribution = getStoredAttribution();
      const notesWithAttr = appendAttributionNote(result.summaryText);
      const serviceLabel = `ROI Report — ${result.industry.label} (${result.channelLabel})`;

      const [leadRes, msgRes] = await Promise.all([
        supabase.from("leads").insert({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim() || null,
          company: company.trim() || null,
          service: serviceLabel,
          source: "roi_calculator",
          stage: "new",
          priority: "high",
          notes: notesWithAttr,
        }),
        supabase.from("contact_messages").insert({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          subject: serviceLabel,
          message: notesWithAttr,
        }),
      ]);

      if (leadRes.error && msgRes.error) {
        throw new Error(leadRes.error.message || msgRes.error.message);
      }

      track(
        ANALYTICS_EVENTS.QUOTE_SUBMIT,
        {
          placement: "roi_calculator",
          service: serviceLabel,
          value: result.expectedRevenue,
        },
        { beacon: true },
      );

      trackMetaLead({
        leadSource: "roi_calculator",
        serviceName: serviceLabel,
        userData: {
          email: email.trim().toLowerCase(),
          phone: phone.trim() || undefined,
          name: name.trim() || undefined,
        },
      });

      void fetch("/api/leads/notify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        keepalive: true,
        body: JSON.stringify({
          source: "quote",
          name: name.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.trim() || undefined,
          company: company.trim() || undefined,
          service: serviceLabel,
          budget: `${formatRoiMoney(monthlyBudget, currency)}/mo`,
          details: notesWithAttr.slice(0, 3000),
          attribution: attribution ?? undefined,
        }),
      }).catch(() => {});

      setSubmitted(true);
      toast.success("Your custom ROI report request has been saved! Check your inbox shortly.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not send report request right now.");
    } finally {
      setSubmitting(false);
    }
  };

  const jsonLdGraph = [
    buildWebPageSchema({
      path: "/roi-calculator",
      title: "Interactive ROI & Growth Calculator | AYMO DIGITAL",
      description:
        "Estimate monthly leads, customers, projected revenue, and ROAS by industry and budget.",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "ROI Calculator", path: "/roi-calculator" },
    ]),
  ];

  return (
    <>
      <JsonLd data={jsonLdGraph} />
      <SiteHeader />
      <main className="min-h-screen bg-background text-foreground">
        <PageHero
          eyebrow="Free Growth Tool"
          title="Estimate your monthly"
          highlight="ROI & Revenue."
          text="Pick your industry, ad budget, and channel mix to model projected leads, customers, and 6-month revenue growth."
        />

        <section className="page-shell pb-20">
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Left: Interactive Controls */}
            <div className="space-y-6 rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 font-display text-lg font-bold text-espresso">
                  <Calculator className="size-4 text-primary" /> Your Inputs
                </h2>
                <div className="inline-flex rounded-full border border-border bg-background p-0.5">
                  {(["USD", "GBP", "PKR"] as const).map((cur) => (
                    <button
                      key={cur}
                      type="button"
                      onClick={() => handleCurrencyChange(cur)}
                      className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                        currency === cur
                          ? "bg-espresso text-white"
                          : "text-muted-foreground hover:text-espresso"
                      }`}
                    >
                      {cur}
                    </button>
                  ))}
                </div>
              </div>

              {/* Industry */}
              <div className="space-y-2">
                <label htmlFor="roi-industry" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Industry
                </label>
                <select
                  id="roi-industry"
                  value={industryId}
                  onChange={(e) => handleIndustryChange(e.target.value)}
                  className="h-11 w-full rounded-xl border border-border bg-background px-3 text-sm font-medium text-foreground"
                >
                  {ROI_INDUSTRIES.map((ind) => (
                    <option key={ind.id} value={ind.id}>
                      {ind.label}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-muted-foreground">{result.industry.notes}</p>
              </div>

              {/* Channel Mix */}
              <div className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Growth Channel Strategy
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {ROI_CHANNELS.map((ch) => (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => setChannelMix(ch.id)}
                      className={`rounded-xl border px-3 py-2.5 text-left text-xs font-bold transition ${
                        channelMix === ch.id
                          ? "border-espresso bg-espresso text-white"
                          : "border-border bg-background text-foreground hover:border-espresso/40"
                      }`}
                    >
                      {ch.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Monthly Budget */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <label htmlFor="roi-budget">Monthly Growth Budget</label>
                  <span className="text-sm normal-case text-espresso">
                    {formatRoiMoney(monthlyBudget, currency)}
                  </span>
                </div>
                <input
                  id="roi-budget"
                  type="range"
                  min={fx.minBudget}
                  max={fx.maxBudget}
                  step={fx.stepBudget}
                  value={monthlyBudget}
                  onChange={(e) => setMonthlyBudget(Number(e.target.value))}
                  className="w-full accent-espresso"
                />
                <div className="flex justify-between text-[11px] text-muted-foreground">
                  <span>{formatRoiMoney(fx.minBudget, currency)}</span>
                  <span>{formatRoiMoney(fx.maxBudget, currency)}</span>
                </div>
              </div>

              {/* Avg Deal / Order Value */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <label htmlFor="roi-deal-value" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Avg Order / Deal ({currency})
                  </label>
                  <input
                    id="roi-deal-value"
                    type="number"
                    min={1}
                    value={dealValue}
                    onChange={(e) => setDealValue(Math.max(1, Number(e.target.value) || 0))}
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm font-semibold text-foreground"
                  />
                </div>
                <div className="space-y-1.5">
                  <label htmlFor="roi-close-rate" className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Lead Close Rate (%)
                  </label>
                  <input
                    id="roi-close-rate"
                    type="number"
                    min={1}
                    max={100}
                    placeholder={`${result.industry.closeRatePct}% benchmark`}
                    value={customCloseRate}
                    onChange={(e) => setCustomCloseRate(e.target.value)}
                    disabled={industryId === "ecommerce"}
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm font-semibold text-foreground disabled:opacity-50"
                  />
                </div>
              </div>
            </div>

            {/* Right: Live Results + Lead Capture */}
            <div className="space-y-6 lg:col-span-7">
              {/* Primary KPI Grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { label: "Est. Clicks / Mo", value: result.estimatedClicks.toLocaleString("en-US") },
                  { label: "Est. Leads / Mo", value: result.estimatedLeads.toLocaleString("en-US") },
                  { label: "Est. Cost / Lead", value: formatRoiMoney(result.costPerLead, currency) },
                  { label: "Projected ROAS", value: `${result.estimatedRoas}x` },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-2xl border border-border bg-card p-4 shadow-xs">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      {stat.label}
                    </div>
                    <div className="mt-1 font-display text-2xl font-extrabold text-espresso">
                      {stat.value}
                    </div>
                  </div>
                ))}
              </div>

              {/* Revenue Scenario Band */}
              <div className="rounded-3xl border border-espresso/15 bg-espresso p-6 text-white shadow-lg sm:p-8">
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-white/70">
                      <TrendingUp className="size-3.5" /> Expected Monthly Revenue
                    </div>
                    <div className="mt-1 font-display text-4xl font-extrabold sm:text-5xl">
                      {formatRoiMoney(result.expectedRevenue, currency)}
                    </div>
                    <p className="mt-1 text-xs text-white/75">
                      Conservative: {formatRoiMoney(result.conservativeRevenue, currency)} · Optimistic:{" "}
                      {formatRoiMoney(result.optimisticRevenue, currency)} · Est. ROI:{" "}
                      <strong>{result.estimatedRoiPct >= 0 ? `+${result.estimatedRoiPct}%` : `${result.estimatedRoiPct}%`}</strong>
                    </p>
                  </div>
                  <div className="rounded-2xl bg-white/10 px-4 py-3 text-right">
                    <div className="text-[11px] uppercase tracking-wider text-white/70">
                      Est. New Customers
                    </div>
                    <div className="font-display text-2xl font-bold">
                      {result.estimatedCustomers}/mo
                    </div>
                  </div>
                </div>

                {/* 6-Month Ramp Bar Chart */}
                <div className="mt-6 border-t border-white/15 pt-5">
                  <div className="mb-3 text-xs font-semibold text-white/80">
                    6-Month Projected Revenue Ramp ({result.channelLabel})
                  </div>
                  <div className="grid grid-cols-6 items-end gap-2 sm:gap-3">
                    {result.sixMonthProjection.map((bar) => {
                      const heightPct = Math.max(18, Math.round((bar.revenue / maxMonthlyRev) * 100));
                      return (
                        <div key={bar.month} className="flex flex-col items-center gap-1.5">
                          <div className="text-[10px] font-semibold text-white/75 truncate max-w-full">
                            {formatRoiMoney(bar.revenue, currency)}
                          </div>
                          <div className="flex h-24 w-full items-end rounded-lg bg-white/10 p-1">
                            <div
                              className="w-full rounded-md bg-white transition-all duration-300"
                              style={{ height: `${heightPct}%` }}
                            />
                          </div>
                          <div className="text-[11px] font-bold text-white/90">{bar.month}</div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Lead Capture Form */}
              <div className="rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
                {submitted ? (
                  <div className="py-6 text-center">
                    <CheckCircle2 className="mx-auto size-10 text-emerald-600" />
                    <h3 className="mt-3 font-display text-xl font-bold text-espresso">
                      Your ROI Report Is On Its Way!
                    </h3>
                    <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                      Our team received your custom forecast for <strong>{result.industry.label}</strong> and will send your tailored channel breakdown shortly.
                    </p>
                    <div className="mt-5 flex flex-wrap justify-center gap-3">
                      <Link
                        to="/work"
                        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-espresso px-5 text-xs font-bold text-white hover:bg-cocoa"
                      >
                        Explore Case Studies <ArrowRight className="size-3.5" />
                      </Link>
                      <Link
                        to="/contact"
                        search={{ mode: "booking" }}
                        className="inline-flex h-10 items-center gap-1.5 rounded-full border border-border px-5 text-xs font-bold text-foreground hover:bg-muted"
                      >
                        Book a Strategy Call
                      </Link>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleReportSubmit} className="space-y-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-espresso">
                        Send My Custom ROI Report (Email &amp; WhatsApp)
                      </h3>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Get this forecast saved with a practical 90-day execution roadmap tailored to {result.industry.label}.
                      </p>
                    </div>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        required
                        placeholder="Your name *"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        className="h-11 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground"
                      />
                      <input
                        type="email"
                        required
                        placeholder="Business email *"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="h-11 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground"
                      />
                      <input
                        type="tel"
                        placeholder="WhatsApp number (optional)"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className="h-11 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground"
                      />
                      <input
                        type="text"
                        placeholder="Company / website (optional)"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        className="h-11 rounded-xl border border-border bg-background px-3.5 text-sm text-foreground"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-espresso px-6 text-sm font-bold text-white transition hover:bg-cocoa disabled:opacity-60 sm:w-auto"
                    >
                      {submitting ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <Send className="size-4" />
                      )}
                      Email &amp; WhatsApp My Report
                    </button>
                  </form>
                )}
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
