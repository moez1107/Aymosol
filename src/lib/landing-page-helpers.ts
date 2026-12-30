export type LandingSectionType =
  | "hero"
  | "stats"
  | "pain_points"
  | "modules_5in1"
  | "comparison"
  | "how_it_works"
  | "pricing"
  | "testimonials"
  | "faq"
  | "cta_form"
  | "custom_banner";

export type SectionBgTone = "dark" | "charcoal" | "cream" | "amber_tint";

export interface LandingCardItem {
  id: string;
  tag?: string;
  title: string;
  subtitle?: string;
  description: string;
  metric?: string;
  bullets?: string[];
  highlighted?: boolean;
}

export interface LandingComparisonRow {
  id: string;
  feature: string;
  others: string;
  ours: string;
}

export interface LandingSection {
  id: string;
  type: LandingSectionType;
  visible: boolean;
  tone: SectionBgTone;
  badge: string;
  heading: string;
  highlight: string;
  subheading: string;
  body: string;
  imageUrl?: string;
  videoUrl?: string;
  primaryCtaLabel?: string;
  primaryCtaHref?: string;
  secondaryCtaLabel?: string;
  secondaryCtaHref?: string;
  items: LandingCardItem[];
  comparisonRows?: LandingComparisonRow[];
}

export interface LandingGlobalSettings {
  brandName: string;
  brandTagline: string;
  announcementEnabled: boolean;
  announcementText: string;
  accentHex: string;
  whatsappNumber: string;
  whatsappPrefill: string;
  headerCtaLabel: string;
  headerCtaHref: string;
  footerNote: string;
  footerAddress: string;
  footerPhone: string;
  footerEmail: string;
  footerCopyright: string;
  seoTitle: string;
  seoDescription: string;
}

export interface LandingPageConfig {
  slug: "restaurants";
  updatedAt: string;
  global: LandingGlobalSettings;
  sections: LandingSection[];
}

export const SECTION_TYPE_LABELS: Record<LandingSectionType, string> = {
  hero: "Hero Section (Image + Headlines + CTAs)",
  stats: "Metrics / Impact Strip",
  pain_points: "Restaurant Owner Pain Points",
  modules_5in1: "5-in-1 System Modules Grid",
  comparison: "Commission Apps vs Your Own System",
  how_it_works: "Go-Live Roadmap Steps",
  pricing: "Pricing Plans",
  testimonials: "Owner Stories / Testimonials",
  faq: "Frequently Asked Questions",
  cta_form: "Live Demo & WhatsApp Lead Form",
  custom_banner: "Custom Text / Promo Block",
};

export function createNewSection(type: LandingSectionType): LandingSection {
  const id = `sec-${type}-${Date.now().toString(36)}`;
  if (type === "custom_banner") {
    return {
      id,
      type,
      visible: true,
      tone: "amber_tint",
      badge: "LIMITED ONBOARDING",
      heading: "Add your custom campaign headline here",
      highlight: "headline",
      subheading: "Edit every word, button, color tone, and order directly from the visual builder.",
      body: "Use this block for Ramadan offers, branch-expansion promos, city-specific ad messages, or bonus setup guarantees.",
      primaryCtaLabel: "Book Free Live Demo",
      primaryCtaHref: "#demo-form",
      items: [],
    };
  }
  if (type === "faq") {
    return {
      id,
      type,
      visible: true,
      tone: "cream",
      badge: "FAQ",
      heading: "Common questions from owners",
      highlight: "owners",
      subheading: "",
      body: "",
      items: [
        {
          id: `faq-${Date.now()}`,
          title: "Can we switch without stopping live orders?",
          description: "Yes — we onboard your menu, printers, and QR tables in parallel and switch over during off-peak hours.",
        },
      ],
    };
  }
  if (type === "testimonials") {
    return {
      id,
      type,
      visible: true,
      tone: "dark",
      badge: "REAL FEEDBACK",
      heading: "Trusted by busy kitchens",
      highlight: "busy kitchens",
      subheading: "",
      body: "",
      items: [
        {
          id: `tm-${Date.now()}`,
          title: "Restaurant Owner — Islamabad",
          subtitle: "2 Branches · Dine-In & Delivery",
          description: "Our repeat delivery customers now order directly from our own website — we save huge commission every single month.",
          metric: "0% Commission",
        },
      ],
    };
  }
  if (type === "pricing") {
    return {
      id,
      type,
      visible: true,
      tone: "charcoal",
      badge: "SIMPLE PLANS",
      heading: "One flat system. Zero per-order cut.",
      highlight: "Zero per-order cut.",
      subheading: "Choose the package built for your branch count.",
      body: "",
      items: [
        {
          id: `pr-${Date.now()}`,
          tag: "NEW PLAN",
          title: "Starter Branch",
          metric: "PKR 65,000",
          subtitle: "Setup + monthly support",
          description: "Ideal for single-outlet restaurants moving off commission apps.",
          bullets: ["Branded Ordering Site", "POS & Billing", "Dine-In QR Menu"],
          highlighted: false,
        },
      ],
    };
  }
  return {
    id,
    type,
    visible: true,
    tone: type === "stats" || type === "comparison" ? "charcoal" : "cream",
    badge: SECTION_TYPE_LABELS[type].toUpperCase().slice(0, 24),
    heading: `New ${SECTION_TYPE_LABELS[type]}`,
    highlight: "",
    subheading: "Click any field on the left panel to customize this block live.",
    body: "",
    primaryCtaLabel: "Book Free Demo",
    primaryCtaHref: "#demo-form",
    items: [
      {
        id: `it-${Date.now()}`,
        tag: "01",
        title: "Editable Item Title",
        description: "Describe the exact benefit for restaurant owners here.",
      },
    ],
  };
}

export const DEFAULT_RESTAURANT_LANDING_CONFIG: LandingPageConfig = {
  slug: "restaurants",
  updatedAt: "2026-12-27T00:00:00.000Z",
  global: {
    brandName: "AYMO RESTRO OS",
    brandTagline: "5-in-1 Independent Restaurant System",
    announcementEnabled: true,
    announcementText: "STOP PAYING 25–30% COMMISSION ON EVERY ORDER — LAUNCH YOUR OWN 5-IN-1 SYSTEM IN 7 DAYS",
    accentHex: "#7C3AED",
    whatsappNumber: "",
    whatsappPrefill: "Assalam-o-Alaikum! I saw your 5-in-1 Restaurant OS ad and want a live demo for my restaurant.",
    headerCtaLabel: "Book Free Demo",
    headerCtaHref: "#demo-form",
    footerNote: "Built in Pakistan for restaurants that want to own their customers, cashflow, and brand — with zero dependency on third-party delivery apps.",
    footerAddress: "Islamabad & Rawalpindi, Pakistan · Serving PK, UK & GCC Chains",
    footerPhone: "",
    footerEmail: "hello@aymo.digital",
    footerCopyright: "© 2026 AYMO Restro OS — Powered by AYMO Digital. All rights reserved.",
    seoTitle: "5-in-1 Restaurant OS — Ordering Site, POS & QR | AYMO",
    seoDescription:
      "Stop paying 25–30% delivery app fees. Run branded ordering, cloud POS, KDS, rider dispatch, and QR dine-in from one restaurant dashboard.",
  },
  sections: [
    {
      id: "sec-hero",
      type: "hero",
      visible: true,
      tone: "cream",
      badge: "5-IN-1 ALL-IN-ONE RESTAURANT SYSTEM",
      heading: "Run Your Entire Restaurant. Keep 100% of Every Order.",
      highlight: "Keep 100% of Every Order.",
      subheading:
        "No more 25–30% commissions, lost kitchen slips, or rider cash confusion. Get your own Ordering Website, Cloud POS, KDS Kitchen Screen, In-House Rider App, and Dine-In QR System — inside one unified owner dashboard.",
      body: "Complete setup, menu upload, and staff training handled by our team.",
      imageUrl: "/restaurant-os-hero.jpg",
      videoUrl: "/assets/aistudio/lv_0_20261230142634__1___1__b600d00b.mp4",
      primaryCtaLabel: "Get Free Live Demo",
      primaryCtaHref: "#demo-form",
      secondaryCtaLabel: "See All 5 Modules",
      secondaryCtaHref: "#modules",
      items: [
        { id: "hb1", title: "0% Commission", description: "Keep your full profit margin" },
        { id: "hb2", title: "1 Owner Dashboard", description: "Dine-in, takeaway & delivery" },
        { id: "hb3", title: "7-Day Go-Live", description: "Menu & staff trained for you" },
      ],
    },
    {
      id: "sec-stats",
      type: "stats",
      visible: true,
      tone: "charcoal",
      badge: "THE REAL MATH",
      heading: "What independent restaurants save when they own the system",
      highlight: "own the system",
      subheading: "",
      body: "",
      items: [
        { id: "st1", metric: "25–30%", title: "Saved on Direct Orders", description: "No aggregator cut on repeat customers" },
        { id: "st2", metric: "5 in 1", title: "Tools Replaced", description: "Site, POS, KDS, Rider & QR unified" },
        { id: "st3", metric: "100%", title: "Customer Data Yours", description: "Phone numbers, order history & promos" },
        { id: "st4", metric: "7 Days", title: "Full Launch Speed", description: "Parallel setup with zero downtime" },
      ],
    },
    {
      id: "sec-pain",
      type: "pain_points",
      visible: true,
      tone: "cream",
      badge: "SOUND FAMILIAR?",
      heading: "Why most restaurant owners feel exhausted by Friday night rush",
      highlight: "exhausted",
      subheading: "Juggling 4 separate vendors, WhatsApp chats, and paper slips quietly leaks thousands every week.",
      body: "",
      items: [
        {
          id: "pn1",
          tag: "PROFIT LEAK",
          title: "Paying 25–30% on YOUR OWN repeat buyers",
          description: "A regular customer orders from your restaurant again — yet a third-party app takes the profit and hides their phone number from you.",
        },
        {
          id: "pn2",
          tag: "KITCHEN CHAOS",
          title: "Lost paper slips & delayed rush orders",
          description: "Waiters shouting tickets, missing modifiers, and wrong dishes going out slow down table turnover and hurt Google reviews.",
        },
        {
          id: "pn3",
          tag: "RIDER & CASH GAPS",
          title: "No visibility once food leaves the counter",
          description: "Owners don't know which rider took which bill, how long delivery took, or whether exact COD cash was settled at closing.",
        },
        {
          id: "pn4",
          tag: "ZERO CONTROL",
          title: "4 separate software bills that don't talk",
          description: "One app for POS, WhatsApp for orders, Excel for daily sales, and paper menus — updating one burger price takes half an hour.",
        },
      ],
    },
    {
      id: "sec-modules",
      type: "modules_5in1",
      visible: true,
      tone: "amber_tint",
      badge: "THE COMPLETE 5-IN-1 ENGINE",
      heading: "Everything your restaurant needs — built to work as one.",
      highlight: "work as one.",
      subheading: "Change one price or mark an item sold-out once, and it updates instantly across your website, POS, kitchen screen, and QR tables.",
      body: "",
      items: [
        {
          id: "mod1",
          tag: "MODULE 01",
          title: "Branded Ordering Website",
          subtitle: "Installable PWA · Your Domain · 0% Cut",
          description: "Fast mobile-first ordering site (like our live Pizza King deployment) where guests order delivery or pickup directly with deals, add-ons, coupons, and live tracking.",
          bullets: ["Pizza/modifier options & combo deals", "Live /track-order status & reviews", "Installable PWA + WhatsApp fallback"],
        },
        {
          id: "mod2",
          tag: "MODULE 02",
          title: "Cloud POS & Billing",
          subtitle: "Built for Fast Peak-Hour Punching",
          description: "Take dine-in, takeaway, and phone orders in seconds with table map, split bills, expense logs, cashier shifts, and clean thermal receipt printing.",
          bullets: ["Cashier shift opening/closing & expenses", "Staff access & customer lookup CRM", "Multi-branch sales & profit reports"],
        },
        {
          id: "mod3",
          tag: "MODULE 03",
          title: "Kitchen Display System (KDS)",
          subtitle: "Zero Lost Kitchen Tickets",
          description: "Every POS, Website, and QR order pops straight onto your kitchen screen (/pos/kitchen) with prep timers, station routing, and color-coded urgency.",
          bullets: ["Grill / Fry / Bar station split", "Live prep-time countdown", "1-tap 'Ready for Pickup' bump"],
        },
        {
          id: "mod4",
          tag: "MODULE 04",
          title: "In-House Rider Dispatch",
          subtitle: "18-Screen Dedicated Rider Portal",
          description: "Assign orders to your own riders in one tap, track delivery routes, manage shift schedules, and reconcile rider earnings, wallets, and COD cash automatically.",
          bullets: ["Route map, schedule & team chat", "Rider wallet, earnings & COD ledger", "Performance tracking & order history"],
        },
        {
          id: "mod5",
          tag: "MODULE 05",
          title: "Dine-In QR Table System",
          subtitle: "Unique /table/:code Per Table",
          description: "Guests scan the table QR card, browse rich food photos, order directly to the kitchen, request water/bill, and reorder effortlessly with zero app download.",
          bullets: ["Unique QR code linked to each table", "Synced live with POS & KDS screens", "Instant add-on & dessert upsells"],
        },
        {
          id: "mod6",
          tag: "COMMAND CENTER",
          title: "Unified Owner Dashboard",
          subtitle: "16 Admin Screens · Total Clarity",
          description: "Manage menus, categories, delivery zones, promo coupons, rider fleets, dine-in tables, customer reviews, and live revenue trends from your phone.",
          bullets: ["Delivery zones, coupons & subscriptions", "Instant stock & item-sold-out toggle", "Zero technical headache"],
          highlighted: true,
        },
      ],
    },
    {
      id: "sec-compare",
      type: "comparison",
      visible: true,
      tone: "charcoal",
      badge: "DIRECT COMPARISON",
      heading: "Stop renting your own customers",
      highlight: "renting",
      subheading: "Use aggregators only for new discovery — move every repeat customer to your own 5-in-1 platform.",
      body: "",
      items: [],
      comparisonRows: [
        { id: "c1", feature: "Commission on Direct Orders", others: "25% – 30% per order", ours: "0% — Keep 100%" },
        { id: "c2", feature: "Customer Phone Numbers & Data", others: "Hidden from restaurant", ours: "100% Owned by You" },
        { id: "c3", feature: "POS + KDS + Rider + QR Sync", others: "Separate vendors / broken", ours: "All 5 Built Into 1 Dashboard" },
        { id: "c4", feature: "Instant Menu & Price Updates", others: "Wait days for support approval", ours: "Update Live in 5 Seconds" },
        { id: "c5", feature: "Direct Repeat-Order Promos", others: "Pay extra for ads inside app", ours: "Send WhatsApp / SMS Direct" },
        { id: "c6", feature: "Cash-on-Delivery Rider Control", others: "No in-house ledger", ours: "Exact Per-Rider Closing Balance" },
      ],
    },
    {
      id: "sec-steps",
      type: "how_it_works",
      visible: true,
      tone: "cream",
      badge: "SIMPLE 7-DAY ROLLOUT",
      heading: "Live in 7 days — without shutting down a single shift",
      highlight: "7 days",
      subheading: "Our engineers handle menu digitization, printer testing, QR cards, and cashier/kitchen training.",
      body: "",
      items: [
        { id: "hw1", tag: "STEP 01", title: "15-Min Live Walkthrough", description: "See the exact 5-in-1 system running live with your menu style and order flow." },
        { id: "hw2", tag: "STEP 02", title: "Full Setup & Branding", description: "We upload your menu, configure taxes/deals, design table QR cards, and connect printers." },
        { id: "hw3", tag: "STEP 03", title: "Staff Training & Soft Launch", description: "Hands-on demo for cashiers, chefs, and riders during off-peak hours." },
        { id: "hw4", tag: "STEP 04", title: "Go Live & Own Your Margin", description: "Start converting flyers, dine-in guests, and repeat orders into 0% commission sales." },
      ],
    },
    {
      id: "sec-pricing",
      type: "pricing",
      visible: true,
      tone: "amber_tint",
      badge: "TRANSPARENT INVESTMENT",
      heading: "Pays for itself in your first month of saved commissions",
      highlight: "first month",
      subheading: "Every plan includes full setup, zero per-order commission, and direct WhatsApp/phone engineering support.",
      body: "",
      items: [
        {
          id: "pr1",
          tag: "SINGLE OUTLET",
          title: "Complete 5-in-1 Branch",
          metric: "Custom Flat Rate",
          subtitle: "Best for cafes, fast food & family restaurants",
          description: "Everything included to replace third-party dependency immediately.",
          bullets: [
            "Branded Ordering Website",
            "Cloud POS & Thermal Receipt Billing",
            "KDS Kitchen Screen + Table QR Ordering",
            "In-House Rider Dispatch & COD Ledger",
            "Full Menu Upload & Staff Training",
          ],
          highlighted: true,
        },
        {
          id: "pr2",
          tag: "MULTI-BRANCH CHAIN",
          title: "Central HQ + Branches",
          metric: "Volume Pricing",
          subtitle: "Best for 2+ branches & central kitchens",
          description: "One master HQ dashboard managing every outlet, menu, and rider fleet.",
          bullets: [
            "All 5 Modules Across Every Branch",
            "Central Menu & Price Push Control",
            "Branch-Wise Profit & Cashier Reports",
            "Priority Same-Hour Support SLA",
            "Custom Domain & Marketing Pixel Setup",
          ],
          highlighted: false,
        },
      ],
    },
    {
      id: "sec-faq",
      type: "faq",
      visible: true,
      tone: "cream",
      badge: "HONEST ANSWERS",
      heading: "Questions every smart restaurant owner asks",
      highlight: "smart restaurant owner",
      subheading: "",
      body: "",
      items: [
        {
          id: "fq1",
          title: "Will I need expensive new hardware?",
          description: "No. The POS, KDS, Rider panel, and Owner Dashboard run cleanly on standard Android tablets, laptops, iPads, or existing desktop PCs with regular thermal printers.",
        },
        {
          id: "fq2",
          title: "Do you charge any percentage commission per order?",
          description: "Never. Whether you receive 100 orders or 10,000 orders a month, you keep 100% of every order placed through your website, POS, and QR tables.",
        },
        {
          id: "fq3",
          title: "What if our internet drops briefly during dinner rush?",
          description: "The interface is lightweight, mobile-data ready (runs smoothly on a 4G hotspot), and preserves order states reliably.",
        },
        {
          id: "fq4",
          title: "Who enters our full menu, categories, add-ons & deals?",
          description: "Our onboarding team digitizes your entire menu, variations, and combo deals — you just approve it before go-live.",
        },
      ],
    },
    {
      id: "sec-cta-form",
      type: "cta_form",
      visible: true,
      tone: "charcoal",
      badge: "BOOK YOUR LIVE DEMO",
      heading: "See Your Own Restaurant Running on the 5-in-1 System",
      highlight: "5-in-1 System",
      subheading: "Leave your details below — we will WhatsApp you a quick 15-minute live demo slot and show exactly how much monthly commission you can save.",
      body: "No hard sell. No technical jargon. Direct call with our restaurant systems team.",
      primaryCtaLabel: "Request Free Live Demo",
      primaryCtaHref: "#demo-form",
      secondaryCtaLabel: "Chat on WhatsApp Now",
      secondaryCtaHref: "#whatsapp",
      items: [],
    },
  ],
};
