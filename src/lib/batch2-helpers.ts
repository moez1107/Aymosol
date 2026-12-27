import type { MarketTrack } from "./batch1-data.ts";
import type { LiveAuditReport } from "./free-audit-helpers.ts";

/* ─────────────────────────────────────────────────────────────
 * 1. INTERACTIVE SCOPE & ROADMAP BUILDER (/scope)
 * ───────────────────────────────────────────────────────────── */

export type ScopeGoalId = "website" | "seo_growth" | "lead_funnel" | "full_system";
export type ScopeTimelineId = "standard" | "accelerated";

export interface ScopeFeatureOption {
  id: string;
  label: string;
  description: string;
  pkPrice: number; // PKR
  intlPrice: number; // GBP
  weeks: number;
  category: "build" | "growth" | "ops";
}

export interface ScopeGoalOption {
  id: ScopeGoalId;
  label: string;
  subtitle: string;
  basePkPrice: number;
  baseIntlPrice: number;
  baseWeeks: number;
  defaultFeatures: string[];
  deliverables: string[];
}

export const SCOPE_GOALS: ScopeGoalOption[] = [
  {
    id: "website",
    label: "High-Converting Website",
    subtitle: "Fast, mobile-first custom build designed to turn visitors into enquiries.",
    basePkPrice: 180000,
    baseIntlPrice: 1800,
    baseWeeks: 3,
    defaultFeatures: ["seo_schema", "analytics_setup"],
    deliverables: [
      "Custom mobile-first responsive UI/UX",
      "Core Web Vitals optimization (90+ target)",
      "Lead capture form + WhatsApp / email routing",
      "Day-1 GitHub repo, domain & hosting ownership",
    ],
  },
  {
    id: "seo_growth",
    label: "SEO & Search Growth System",
    subtitle: "Technical fixes, rankable landing pages, and compounding organic traffic.",
    basePkPrice: 150000,
    baseIntlPrice: 1400,
    baseWeeks: 3,
    defaultFeatures: ["seo_schema", "content_hub"],
    deliverables: [
      "Full technical crawl & speed remediation",
      "Structured JSON-LD schema & XML sitemaps",
      "Target keyword mapping & service/city architecture",
      "Search Console & ranking dashboard setup",
    ],
  },
  {
    id: "lead_funnel",
    label: "Paid Ads & Lead Funnel",
    subtitle: "Meta/Google campaign setup with verified conversion tracking & instant follow-up.",
    basePkPrice: 140000,
    baseIntlPrice: 1500,
    baseWeeks: 2,
    defaultFeatures: ["meta_capi", "crm_routing"],
    deliverables: [
      "Dedicated high-converting campaign landing page",
      "Meta Pixel / CAPI + GA4 server-side deduplication",
      "Automated instant email/WhatsApp lead alerts",
      "Audience architecture & creative testing blueprint",
    ],
  },
  {
    id: "full_system",
    label: "Complete Growth & Operations Stack",
    subtitle: "Website + SEO + Paid Tracking + Client/CRM workflow built as one clean engine.",
    basePkPrice: 360000,
    baseIntlPrice: 3600,
    baseWeeks: 5,
    defaultFeatures: ["seo_schema", "meta_capi", "crm_routing", "booking_engine"],
    deliverables: [
      "Full custom SSR web platform & CMS controls",
      "Technical SEO, schema graph & sitemap automation",
      "Meta CAPI, GA4 & Consent Mode v2 compliance",
      "CRM pipeline, booking calendar & automated proposals",
    ],
  },
];

export const SCOPE_FEATURES: ScopeFeatureOption[] = [
  {
    id: "seo_schema",
    label: "Technical SEO & Schema Graph",
    description: "JSON-LD markup, canonical hygiene, XML sitemaps & Search Console verification.",
    pkPrice: 45000,
    intlPrice: 450,
    weeks: 0.5,
    category: "growth",
  },
  {
    id: "meta_capi",
    label: "Meta CAPI & Consent Mode v2",
    description: "Server-side event deduplication + UK/EU privacy-compliant tracking gate.",
    pkPrice: 55000,
    intlPrice: 550,
    weeks: 0.5,
    category: "growth",
  },
  {
    id: "analytics_setup",
    label: "Live Conversion Analytics",
    description: "Track WhatsApp clicks, calls, form submissions & exact ad-source attribution.",
    pkPrice: 35000,
    intlPrice: 350,
    weeks: 0.25,
    category: "growth",
  },
  {
    id: "crm_routing",
    label: "CRM Pipeline & Auto Lead Scoring",
    description: "Hot / Warm / Cold scoring with Day-2 & Day-7 drip follow-up readiness.",
    pkPrice: 70000,
    intlPrice: 650,
    weeks: 1,
    category: "ops",
  },
  {
    id: "booking_engine",
    label: "Real-Time Booking Calendar",
    description: "Live available slots, auto-generated video meeting links & .ics calendar invites.",
    pkPrice: 50000,
    intlPrice: 500,
    weeks: 0.5,
    category: "ops",
  },
  {
    id: "payments_flow",
    label: "Online Payments & PDF Receipts",
    description: "Stripe / bank transfer proof workflow with automated invoice PDF receipts.",
    pkPrice: 85000,
    intlPrice: 750,
    weeks: 1,
    category: "ops",
  },
  {
    id: "content_hub",
    label: "Case Studies & Content Hub",
    description: "Rankable article/case-study templates engineered for organic search & AI visibility.",
    pkPrice: 60000,
    intlPrice: 600,
    weeks: 1,
    category: "build",
  },
  {
    id: "portal_access",
    label: "Dedicated Client Portal Workspace",
    description: "Live tasks, milestone approvals, Friday reports & private delivery chat.",
    pkPrice: 95000,
    intlPrice: 900,
    weeks: 1,
    category: "ops",
  },
];

export interface ScopeRoadmapPhase {
  phase: string;
  weekLabel: string;
  title: string;
  items: string[];
  paymentPct: number;
}

export interface ScopeEstimateResult {
  track: MarketTrack;
  currency: "PKR" | "GBP";
  goal: ScopeGoalOption;
  selectedFeatures: ScopeFeatureOption[];
  timeline: ScopeTimelineId;
  totalWeeks: number;
  lowEstimate: number;
  highEstimate: number;
  milestones: ScopeRoadmapPhase[];
  allDeliverables: string[];
}

export function calculateProjectScope(params: {
  track: MarketTrack;
  goalId: ScopeGoalId;
  featureIds: string[];
  timeline: ScopeTimelineId;
}): ScopeEstimateResult {
  const goal = SCOPE_GOALS.find((g) => g.id === params.goalId) ?? SCOPE_GOALS[0]!;
  const chosenSet = new Set(params.featureIds);
  const selectedFeatures = SCOPE_FEATURES.filter((f) => chosenSet.has(f.id));
  const isPk = params.track === "pk";
  const currency = isPk ? "PKR" : "GBP";

  const baseCost = isPk ? goal.basePkPrice : goal.baseIntlPrice;
  const featCost = selectedFeatures.reduce((sum, f) => sum + (isPk ? f.pkPrice : f.intlPrice), 0);
  const rawWeeks =
    goal.baseWeeks + selectedFeatures.reduce((sum, f) => sum + f.weeks, 0);

  const speedMultiplier = params.timeline === "accelerated" ? 1.2 : 1;
  const subtotal = (baseCost + featCost) * speedMultiplier;
  const roundStep = isPk ? 5000 : 50;
  const lowEstimate = Math.round((subtotal * 0.95) / roundStep) * roundStep;
  const highEstimate = Math.round((subtotal * 1.15) / roundStep) * roundStep;

  const adjustedWeeks =
    params.timeline === "accelerated"
      ? Math.max(2, Math.ceil(rawWeeks * 0.72))
      : Math.max(2, Math.ceil(rawWeeks));

  const w1End = 1;
  const w2End = Math.max(2, Math.ceil(adjustedWeeks * 0.65));

  const milestones: ScopeRoadmapPhase[] = [
    {
      phase: "Milestone 1",
      weekLabel: `Week ${w1End}`,
      title: "Architecture, Tracking Spec & UI Direction",
      items: [
        "Kick-off call & written scope freeze",
        "Conversion wireframe & visual direction",
        "Day-1 repo, DNS & analytics ownership setup",
      ],
      paymentPct: 30,
    },
    {
      phase: "Milestone 2",
      weekLabel: `Week ${w1End + 1}–${w2End}`,
      title: "Engineering Build & Core Integrations",
      items: [
        ...goal.deliverables.slice(0, 2),
        ...selectedFeatures.slice(0, 3).map((f) => f.label),
      ],
      paymentPct: 45,
    },
    {
      phase: "Milestone 3",
      weekLabel: `Week ${Math.min(adjustedWeeks, w2End + 1)}–${adjustedWeeks}`,
      title: "QA, Launch Cutover & 30-Day Warranty",
      items: [
        "Mobile speed, SEO & tracking verification",
        "Production launch & async walkthrough video",
        "Clean handover with 30-day bug-fix warranty",
      ],
      paymentPct: 25,
    },
  ];

  const allDeliverables = [
    ...goal.deliverables,
    ...selectedFeatures.map((f) => f.label),
  ];

  return {
    track: params.track,
    currency,
    goal,
    selectedFeatures,
    timeline: params.timeline,
    totalWeeks: adjustedWeeks,
    lowEstimate,
    highEstimate,
    milestones,
    allDeliverables,
  };
}

/* ─────────────────────────────────────────────────────────────
 * 2. HEAD-TO-HEAD COMPETITOR BATTLECARD
 * ───────────────────────────────────────────────────────────── */

export interface BattlecardCategoryDiff {
  key: "seo" | "speed" | "meta" | "mobile";
  label: string;
  yours: number;
  competitor: number;
  delta: number; // yours - competitor
  winner: "you" | "competitor" | "tie";
}

export interface CompetitorBattlecard {
  yours: LiveAuditReport;
  competitor: LiveAuditReport;
  overallDelta: number;
  winner: "you" | "competitor" | "tie";
  headline: string;
  categoryDiffs: BattlecardCategoryDiff[];
  gapsToClose: Array<{ label: string; severity: string; fix: string }>;
  yourStrengths: string[];
}

export function compareAuditReports(
  yours: LiveAuditReport,
  competitor: LiveAuditReport,
): CompetitorBattlecard {
  const overallDelta = yours.overallScore - competitor.overallScore;
  const winner: "you" | "competitor" | "tie" =
    overallDelta >= 2 ? "you" : overallDelta <= -2 ? "competitor" : "tie";

  const headline =
    winner === "competitor"
      ? `${competitor.hostname} leads by ${Math.abs(overallDelta)} points — closing these gaps directly recovers lost traffic and trust.`
      : winner === "you"
        ? `${yours.hostname} is ahead by ${overallDelta} points — sharpen the remaining technical checks to widen the gap.`
        : `Dead heat (${yours.overallScore} vs ${competitor.overallScore}). Whoever fixes speed & conversion structure first pulls ahead.`;

  const categoryDiffs: BattlecardCategoryDiff[] = yours.categories.map((cat) => {
    const compCat = competitor.categories.find((c) => c.key === cat.key);
    const compScore = compCat?.score ?? 0;
    const delta = cat.score - compScore;
    return {
      key: cat.key,
      label: cat.label,
      yours: cat.score,
      competitor: compScore,
      delta,
      winner: delta >= 2 ? "you" : delta <= -2 ? "competitor" : "tie",
    };
  });

  const gapsToClose: Array<{ label: string; severity: string; fix: string }> = [];
  const yourStrengths: string[] = [];

  for (const yc of yours.checks) {
    const cc = competitor.checks.find((item) => item.id === yc.id);
    if (!yc.passed && cc?.passed) {
      gapsToClose.push({
        label: `${yc.label} (competitor passes, yours fails)`,
        severity: yc.severity,
        fix: yc.fix,
      });
    } else if (yc.passed && cc && !cc.passed) {
      yourStrengths.push(yc.label);
    }
  }

  // Fill with remaining critical own failures if few head-to-head diffs
  if (gapsToClose.length < 3) {
    for (const yc of yours.checks) {
      if (!yc.passed && !gapsToClose.some((g) => g.label.startsWith(yc.label))) {
        gapsToClose.push({
          label: yc.label,
          severity: yc.severity,
          fix: yc.fix,
        });
      }
      if (gapsToClose.length >= 6) break;
    }
  }

  return {
    yours,
    competitor,
    overallDelta,
    winner,
    headline,
    categoryDiffs,
    gapsToClose: gapsToClose.slice(0, 8),
    yourStrengths: yourStrengths.slice(0, 6),
  };
}

/* ─────────────────────────────────────────────────────────────
 * 3. SHAREABLE BOARDROOM BRIEF (/brief/$id)
 * ───────────────────────────────────────────────────────────── */

export type BriefKind = "audit" | "compare" | "scope";

export interface ShareableBriefRecord {
  id: string;
  kind: BriefKind;
  title: string;
  preparedFor: string;
  createdAt: string;
  summary: string;
  payload: Record<string, unknown>;
}
