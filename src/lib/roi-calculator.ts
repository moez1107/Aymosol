export type RoiCurrency = "USD" | "GBP" | "PKR";

export type RoiChannelMix = "meta_ads" | "google_ads" | "seo_content" | "full_stack";

export interface RoiIndustryBenchmark {
  id: string;
  label: string;
  avgCpcUsd: number;
  landingCvrPct: number;
  closeRatePct: number;
  defaultDealValueUsd: number;
  notes: string;
}

export const ROI_INDUSTRIES: RoiIndustryBenchmark[] = [
  {
    id: "ecommerce",
    label: "E-Commerce & Retail",
    avgCpcUsd: 0.72,
    landingCvrPct: 2.8,
    closeRatePct: 100,
    defaultDealValueUsd: 85,
    notes: "Direct storefront checkout with abandoned-cart recovery.",
  },
  {
    id: "realestate",
    label: "Real Estate & Property",
    avgCpcUsd: 1.65,
    landingCvrPct: 5.5,
    closeRatePct: 6,
    defaultDealValueUsd: 3500,
    notes: "Commission/fee value per closed qualified investor or buyer.",
  },
  {
    id: "healthcare",
    label: "Healthcare & Clinics",
    avgCpcUsd: 1.35,
    landingCvrPct: 7.2,
    closeRatePct: 28,
    defaultDealValueUsd: 420,
    notes: "Average lifetime booking value per new patient.",
  },
  {
    id: "saas",
    label: "SaaS & B2B Software",
    avgCpcUsd: 2.4,
    landingCvrPct: 4.1,
    closeRatePct: 18,
    defaultDealValueUsd: 1800,
    notes: "Projected annual contract value (ACV) or setup retainer.",
  },
  {
    id: "education",
    label: "Education & Coaching",
    avgCpcUsd: 0.95,
    landingCvrPct: 6.4,
    closeRatePct: 16,
    defaultDealValueUsd: 650,
    notes: "Average enrollment fee or cohort package value.",
  },
  {
    id: "services",
    label: "Local Services & Agencies",
    avgCpcUsd: 1.45,
    landingCvrPct: 6.0,
    closeRatePct: 22,
    defaultDealValueUsd: 950,
    notes: "Lead-to-call funnel with WhatsApp speed-to-lead routing.",
  },
  {
    id: "hospitality",
    label: "Travel & Hospitality",
    avgCpcUsd: 0.68,
    landingCvrPct: 4.6,
    closeRatePct: 24,
    defaultDealValueUsd: 780,
    notes: "Direct booking packages with automated itinerary quotes.",
  },
];

export const ROI_CHANNELS: {
  id: RoiChannelMix;
  label: string;
  cpcFactor: number;
  cvrLift: number;
  rampCurve: number[];
}[] = [
  {
    id: "meta_ads",
    label: "Meta Ads (FB/IG)",
    cpcFactor: 0.85,
    cvrLift: 1.0,
    rampCurve: [0.65, 0.85, 1.0, 1.08, 1.15, 1.2],
  },
  {
    id: "google_ads",
    label: "Google Search Ads",
    cpcFactor: 1.25,
    cvrLift: 1.38,
    rampCurve: [0.75, 0.92, 1.0, 1.06, 1.1, 1.14],
  },
  {
    id: "seo_content",
    label: "SEO & Content",
    cpcFactor: 0.55,
    cvrLift: 1.15,
    rampCurve: [0.25, 0.45, 0.7, 0.95, 1.2, 1.45],
  },
  {
    id: "full_stack",
    label: "Full-Stack Growth",
    cpcFactor: 0.88,
    cvrLift: 1.45,
    rampCurve: [0.6, 0.88, 1.08, 1.24, 1.38, 1.52],
  },
];

export const CURRENCY_RATES_FROM_USD: Record<RoiCurrency, { symbol: string; perUsd: number; minBudget: number; maxBudget: number; stepBudget: number; defaultBudget: number }> = {
  USD: { symbol: "$", perUsd: 1, minBudget: 500, maxBudget: 25000, stepBudget: 250, defaultBudget: 2500 },
  GBP: { symbol: "£", perUsd: 0.79, minBudget: 400, maxBudget: 20000, stepBudget: 200, defaultBudget: 2000 },
  PKR: { symbol: "PKR ", perUsd: 278, minBudget: 100000, maxBudget: 5000000, stepBudget: 50000, defaultBudget: 450000 },
};

export function formatRoiMoney(amount: number, currency: RoiCurrency): string {
  const meta = CURRENCY_RATES_FROM_USD[currency];
  return `${meta.symbol}${Math.round(amount).toLocaleString("en-US")}`;
}

export interface RoiInput {
  industryId: string;
  currency: RoiCurrency;
  monthlyBudget: number;
  dealValue: number;
  channelMix: RoiChannelMix;
  closeRateOverridePct?: number | undefined;
}

export interface RoiResult {
  industry: RoiIndustryBenchmark;
  channelLabel: string;
  estimatedClicks: number;
  estimatedLeads: number;
  estimatedCustomers: number;
  conservativeRevenue: number;
  expectedRevenue: number;
  optimisticRevenue: number;
  estimatedRoas: number;
  estimatedRoiPct: number;
  costPerLead: number;
  sixMonthProjection: { month: string; revenue: number; cumulativeRevenue: number }[];
  summaryText: string;
}

export function calculateRoiEstimate(input: RoiInput): RoiResult {
  const industry = ROI_INDUSTRIES.find((i) => i.id === input.industryId) ?? ROI_INDUSTRIES[0]!;
  const channel = ROI_CHANNELS.find((c) => c.id === input.channelMix) ?? ROI_CHANNELS[3]!;
  const fx = CURRENCY_RATES_FROM_USD[input.currency];

  const budget = Math.max(fx.minBudget * 0.2, Number(input.monthlyBudget) || fx.defaultBudget);
  const dealValue = Math.max(1, Number(input.dealValue) || industry.defaultDealValueUsd * fx.perUsd);

  // Convert CPC benchmark to selected currency and adjust for regional market costs (lower nominal CPC in PKR)
  const regionalCpcFactor = input.currency === "PKR" ? 0.42 : 1;
  const effectiveCpc = Math.max(0.05 * fx.perUsd, industry.avgCpcUsd * fx.perUsd * channel.cpcFactor * regionalCpcFactor);
  const estimatedClicks = Math.max(10, Math.round(budget / effectiveCpc));

  const effectiveCvr = Math.min(28, industry.landingCvrPct * channel.cvrLift);
  const estimatedLeads = Math.max(1, Math.round(estimatedClicks * (effectiveCvr / 100)));

  const closeRatePct =
    input.closeRateOverridePct !== undefined && Number.isFinite(input.closeRateOverridePct)
      ? Math.max(1, Math.min(100, input.closeRateOverridePct))
      : industry.closeRatePct;

  const estimatedCustomers =
    industry.id === "ecommerce"
      ? estimatedLeads
      : Math.max(0.5, Math.round(estimatedLeads * (closeRatePct / 100) * 10) / 10);

  const expectedRevenue = Math.round(estimatedCustomers * dealValue);
  const conservativeRevenue = Math.round(expectedRevenue * 0.68);
  const optimisticRevenue = Math.round(expectedRevenue * 1.42);

  const estimatedRoas = Math.round((expectedRevenue / budget) * 10) / 10;
  const estimatedRoiPct = Math.round(((expectedRevenue - budget) / budget) * 100);
  const costPerLead = Math.round(budget / Math.max(1, estimatedLeads));

  let cumulative = 0;
  const sixMonthProjection = channel.rampCurve.map((factor, idx) => {
    const rev = Math.round(expectedRevenue * factor);
    cumulative += rev;
    return {
      month: `M${idx + 1}`,
      revenue: rev,
      cumulativeRevenue: cumulative,
    };
  });

  const summaryText = [
    `[ROI_CALCULATOR]`,
    `Industry: ${industry.label}`,
    `Channel Mix: ${channel.label}`,
    `Monthly Budget: ${formatRoiMoney(budget, input.currency)}`,
    `Avg Deal Value: ${formatRoiMoney(dealValue, input.currency)}`,
    `Est. Monthly Clicks: ${estimatedClicks.toLocaleString("en-US")}`,
    `Est. Qualified Leads: ${estimatedLeads.toLocaleString("en-US")}`,
    `Est. Customers/Sales: ${estimatedCustomers}`,
    `Projected Monthly Revenue: ${formatRoiMoney(expectedRevenue, input.currency)} (Range: ${formatRoiMoney(conservativeRevenue, input.currency)}–${formatRoiMoney(optimisticRevenue, input.currency)})`,
    `Est. ROAS: ${estimatedRoas}x | Est. ROI: ${estimatedRoiPct}%`,
  ].join("\n");

  return {
    industry,
    channelLabel: channel.label,
    estimatedClicks,
    estimatedLeads,
    estimatedCustomers,
    conservativeRevenue,
    expectedRevenue,
    optimisticRevenue,
    estimatedRoas,
    estimatedRoiPct,
    costPerLead,
    sixMonthProjection,
    summaryText,
  };
}
