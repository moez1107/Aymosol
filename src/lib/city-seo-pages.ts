export interface CitySeoPageData {
  slug:
    | "digital-marketing-agency-islamabad"
    | "seo-services-islamabad"
    | "web-development-company-islamabad"
    | "shopify-developer-pakistan"
    | "custom-crm-development-pakistan";
  title: string;
  description: string;
  primaryKeyword: string;
  eyebrow: string;
  h1: string;
  h1Highlight: string;
  lead: string;
  serviceSlug: string;
  marketLabel: string;
  offerTrack: "web" | "seo" | "ads";
  highlights: string[];
  deliverables: { title: string; detail: string }[];
  process: { step: string; title: string; detail: string }[];
  faqs: { q: string; a: string }[];
}

export const CITY_SEO_PAGES: Record<CitySeoPageData["slug"], CitySeoPageData> = {
  "digital-marketing-agency-islamabad": {
    slug: "digital-marketing-agency-islamabad",
    title: "Digital Marketing Agency in Islamabad | AYMO",
    description:
      "Result-driven digital marketing agency in Islamabad for Meta Ads, Google Ads, SEO, and high-converting websites. Full CAPI tracking and clear weekly ROI.",
    primaryKeyword: "digital marketing agency in islamabad",
    eyebrow: "Islamabad · Rawalpindi · UK & UAE",
    h1: "Digital Marketing Agency in",
    h1Highlight: "Islamabad",
    lead: "We combine Meta & Google Ads, local SEO, conversion landing pages, and server-side tracking so every rupee you spend brings measurable enquiries — not vanity likes.",
    serviceSlug: "paid-advertising",
    marketLabel: "Islamabad & Pakistan Businesses",
    offerTrack: "ads",
    highlights: [
      "Meta Pixel + Server-Side CAPI setup",
      "Direct WhatsApp & booking conversion tracking",
      "Dedicated Islamabad creative & media-buying team",
      "100% client-owned ad accounts & analytics",
    ],
    deliverables: [
      {
        title: "Meta & Instagram Lead Funnels",
        detail: "Thumb-stopping ad creatives, laser-focused Islamabad/Pakistan/UK targeting, and instant WhatsApp/form lead routing.",
      },
      {
        title: "Google Search & Maps Ads",
        detail: "Capture high-intent buyers actively searching for your services in Islamabad, Rawalpindi, Lahore, Karachi, and overseas.",
      },
      {
        title: "Conversion Landing Pages",
        detail: "Fast, mobile-first offer pages engineered without distractions so paid traffic actually converts into booked calls.",
      },
      {
        title: "Real ROI Attribution",
        detail: "Live analytics showing exact cost-per-lead, WhatsApp clicks, booked calls, and campaign profit — updated daily.",
      },
    ],
    process: [
      {
        step: "01",
        title: "Audit & Funnel Blueprint",
        detail: "We review your current ads, website speed, tracking gaps, and Islamabad competitors before spending a single rupee.",
      },
      {
        step: "02",
        title: "Tracking & Creative Launch",
        detail: "Install Meta CAPI, GA4, WhatsApp intent tracking, landing pages, and initial ad creative variations.",
      },
      {
        step: "03",
        title: "Weekly Optimization & Scale",
        detail: "Cut wasted spend, refresh winning creatives, double down on converting audiences, and report real enquiries weekly.",
      },
    ],
    faqs: [
      {
        q: "How much does a digital marketing agency in Islamabad cost?",
        a: "Monthly management depends on channels (Meta Ads, Google Ads, SEO, or full growth stack). We offer transparent PKR packages for local businesses and GBP/USD retainers for UK & UAE clients — ad spend is always paid directly to Meta/Google from your own account.",
      },
      {
        q: "Do you own my Meta or Google ad account?",
        a: "Never. Every ad account, pixel, domain, and dataset stays 100% under your ownership from day one.",
      },
      {
        q: "Can you track how many WhatsApp enquiries my ads generate?",
        a: "Yes. We wire Meta Pixel + CAPI contact events and first-party click attribution so you can see exactly which campaign brought WhatsApp clicks, phone calls, and submitted bookings.",
      },
    ],
  },

  "seo-services-islamabad": {
    slug: "seo-services-islamabad",
    title: "SEO Services in Islamabad & Rawalpindi | AYMO",
    description:
      "Rank higher on Google with technical SEO services in Islamabad & Rawalpindi. Local Maps SEO, Core Web Vitals, content strategy, and real monthly leads.",
    primaryKeyword: "seo services in islamabad",
    eyebrow: "Technical SEO · Local Google Maps · AI Search",
    h1: "SEO Services in Islamabad &",
    h1Highlight: "Rawalpindi",
    lead: "Stop losing high-intent Google buyers to competitors. We fix technical indexing, Core Web Vitals, city landing pages, schema markup, and authority building so your brand wins page-one searches.",
    serviceSlug: "seo",
    marketLabel: "Islamabad, Rawalpindi & Global Brands",
    offerTrack: "seo",
    highlights: [
      "www / canonical & Search Console fixes",
      "Core Web Vitals & mobile speed optimization",
      "Local Google Maps & city landing pages",
      "AI search readiness (llms.txt + JSON-LD schema)",
    ],
    deliverables: [
      {
        title: "Technical SEO & Speed Audits",
        detail: "Resolve crawl errors, redirect chains, sitemap issues, canonical mismatches, duplicate titles, and slow mobile JavaScript.",
      },
      {
        title: "On-Page Titles, H1s & Schema",
        detail: "Rewrite commercial page titles, <=155 char meta descriptions, geo-targeted H1s, FAQPage, Service, and Organization schemas.",
      },
      {
        title: "Local SEO & Google Business Profile",
        detail: "Optimize your Islamabad/Rawalpindi GBP profile, local citations, category targeting, and ethical review growth plan.",
      },
      {
        title: "Authority Content & Backlinks",
        detail: "Buyer-intent blog clusters, Clutch/Sortlist/directory profiles, and contextual backlink outreach to grow Domain Rating.",
      },
    ],
    process: [
      {
        step: "01",
        title: "Days 1–30: Technical Foundation",
        detail: "Fix canonical/sitemap consistency, mobile blocking time, titles, H1s, image alts, and Search Console indexing.",
      },
      {
        step: "02",
        title: "Days 31–60: City Pages & Citations",
        detail: "Publish dedicated city/service landing pages, internal link hubs, and verified directory profiles.",
      },
      {
        step: "03",
        title: "Days 61–90: Authority & Enquiries",
        detail: "Scale case studies, real reviews, outreach backlinks, and conversion optimization tied to organic leads.",
      },
    ],
    faqs: [
      {
        q: "How long do SEO services in Islamabad take to show results?",
        a: "Technical fixes and indexing cleanups show up in Google Search Console within 1–3 weeks. Competitive page-one rankings and consistent organic enquiries typically build over 3–6 months depending on domain age and backlinks.",
      },
      {
        q: "Do you guarantee #1 rankings on Google?",
        a: "No honest agency can guarantee a #1 slot because Google controls its algorithm. What we guarantee is transparent technical work, verifiable Search Console progress, clean white-hat backlinks, and weekly reporting.",
      },
      {
        q: "Can you fix an existing React, Next.js, Shopify, or WordPress site?",
        a: "Yes. Our engineering team handles SEO directly in code for React/Vite/Next.js, Shopify Liquid, and WordPress/WooCommerce without breaking design.",
      },
    ],
  },

  "web-development-company-islamabad": {
    slug: "web-development-company-islamabad",
    title: "Web Development Company in Islamabad | AYMO",
    description:
      "Fast custom websites, web apps, and admin panels built by our web development company in Islamabad for Pakistan, UK & UAE brands. Full code ownership.",
    primaryKeyword: "web development company in islamabad",
    eyebrow: "Custom Websites · Web Apps · Admin Panels",
    h1: "Web Development Company in",
    h1Highlight: "Islamabad",
    lead: "We build fast, mobile-first business websites, SaaS platforms, client portals, and custom admin dashboards engineered to pass Core Web Vitals and turn visitors into enquiries.",
    serviceSlug: "web-development",
    marketLabel: "Pakistan, UK, UAE & US Clients",
    offerTrack: "web",
    highlights: [
      "90+ mobile speed & SEO-ready architecture",
      "Custom Admin Panels & Client Portals",
      "WhatsApp, Stripe, JazzCash & Meta CAPI built in",
      "Day-1 GitHub repo, domain & hosting ownership",
    ],
    deliverables: [
      {
        title: "High-Converting Business Websites",
        detail: "Bespoke React, Next.js, or WordPress sites built around clear buyer journeys, fast loading, and real lead capture.",
      },
      {
        title: "Custom Admin Panels & Portals",
        detail: "Manage leads, bookings, inventory, invoices, team roles, and website content without calling a developer every week.",
      },
      {
        title: "API & Payment Integrations",
        detail: "Clean integrations for Stripe, PayPal, Wise, COD/courier APIs, WhatsApp Cloud API, CRM pipelines, and email automation.",
      },
      {
        title: "Security & Production Hardening",
        detail: "Role-based auth, input validation, database RLS, automated backups, HTTPS headers, and zero vendor lock-in.",
      },
    ],
    process: [
      {
        step: "01",
        title: "Scope & Architecture",
        detail: "Define exact pages, features, timeline, and fixed milestone pricing in PKR, GBP, or USD before writing code.",
      },
      {
        step: "02",
        title: "Weekly Sprint Builds",
        detail: "Preview live staging links every week, test on mobile & desktop, and approve each milestone transparently.",
      },
      {
        step: "03",
        title: "Launch, SEO & Handover",
        detail: "Deploy to your own domain/cloud, wire analytics & pixels, verify sitemaps, and hand over full documentation.",
      },
    ],
    faqs: [
      {
        q: "How much does a website cost in Islamabad / Pakistan?",
        a: "Business websites, custom e-commerce stores, and full web apps vary by pages and backend workflows. Visit our /pricing or /scope tool for realistic instant estimates in PKR or GBP.",
      },
      {
        q: "Will I get full source code and domain ownership?",
        a: "Yes. Every project is deployed under your own domain, hosting, and GitHub repository with clean handover — zero hostage retainers.",
      },
      {
        q: "Do you provide post-launch support and updates?",
        a: "Yes. Every build includes a launch support window, plus optional monthly maintenance for backups, speed checks, security updates, and new features.",
      },
    ],
  },

  "shopify-developer-pakistan": {
    slug: "shopify-developer-pakistan",
    title: "Shopify Developer in Pakistan for UK & UAE | AYMO",
    description:
      "Hire expert Shopify developers in Pakistan for UK, UAE & local stores. Fast custom Shopify 2.0 themes, checkout setup, COD/Stripe, and Meta CAPI tracking.",
    primaryKeyword: "shopify developer in pakistan",
    eyebrow: "Shopify 2.0 · UK · UAE · Local COD Stores",
    h1: "Shopify Developer in Pakistan for",
    h1Highlight: "UK, UAE & Local Brands",
    lead: "We design and build fast, high-AOV Shopify 2.0 storefronts without bloated apps that kill mobile conversions — complete with clean Liquid code, payment gateways, and accurate ad tracking.",
    serviceSlug: "shopify-development",
    marketLabel: "UK, UAE, US & Pakistani E-Commerce",
    offerTrack: "web",
    highlights: [
      "Custom Shopify 2.0 & Liquid speed builds",
      "Stripe, Shopify Payments, Tabby & COD setup",
      "Courier integrations (TCS, Leopards, Trax, PostEx)",
      "Server-side Meta CAPI & GA4 e-commerce tracking",
    ],
    deliverables: [
      {
        title: "Custom Shopify Store Setup",
        detail: "Mobile-first product pages, smart bundles, sticky add-to-cart, mega menus, and trust badges built for conversions.",
      },
      {
        title: "Speed & Core Web Vitals Cleanup",
        detail: "Remove heavy third-party apps, optimize Liquid/CSS/images, and improve mobile load times so ad clicks don't bounce.",
      },
      {
        title: "Local & International Checkout",
        detail: "Seamless setup for UK/UAE multi-currency stores (GBP/AED/USD) or Pakistan Cash-on-Delivery confirmation flows.",
      },
      {
        title: "Ad Tracking & Retention Flows",
        detail: "Deduplicated Meta Pixel + CAPI Purchase tracking, TikTok Pixel, and abandoned-cart email/WhatsApp recovery.",
      },
    ],
    process: [
      {
        step: "01",
        title: "Store Blueprint & Wireframe",
        detail: "Map collections, product page hierarchy, upsells, shipping rules, and target market currencies.",
      },
      {
        step: "02",
        title: "Theme Build & Integrations",
        detail: "Build cleanly on Shopify 2.0, load products, connect payments/couriers, and test checkout end-to-end.",
      },
      {
        step: "03",
        title: "QA, Tracking & Launch",
        detail: "Test mobile speed, verify Purchase events inside Meta Events Manager, and train your team to manage orders.",
      },
    ],
    faqs: [
      {
        q: "Can you build a Shopify store for UK or UAE clients from Pakistan?",
        a: "Yes. We regularly build GBP, AED, and USD storefronts with UK/EU morning overlap, GDPR-ready analytics, and transparent milestone invoicing via Stripe or Wise.",
      },
      {
        q: "Do you set up Cash on Delivery (COD) and Pakistani couriers?",
        a: "Yes. We integrate COD order confirmation workflows and local courier plugins (TCS, Leopards, Trax, PostEx) along with WhatsApp order alerts.",
      },
      {
        q: "Can you redesign and speed up my slow existing Shopify store?",
        a: "Yes. We audit unused apps, scripts, and large assets, then rebuild key sections in lightweight Liquid to improve mobile conversion rates.",
      },
    ],
  },

  "custom-crm-development-pakistan": {
    slug: "custom-crm-development-pakistan",
    title: "Custom CRM Development in Pakistan | AYMO",
    description:
      "Custom CRM & ERP development in Pakistan uniting sales pipelines, WhatsApp leads, invoicing, inventory, and team permissions in one secure web platform.",
    primaryKeyword: "custom crm development pakistan",
    eyebrow: "Custom CRM · ERP · Automation Systems",
    h1: "Custom CRM Development in",
    h1Highlight: "Pakistan",
    lead: "Replace messy spreadsheets, lost WhatsApp chats, and expensive per-seat SaaS fees with a custom CRM or ERP built around your exact sales team, approvals, billing, and reporting.",
    serviceSlug: "crm-erp",
    marketLabel: "Growing SMEs, Agencies, Clinics & Distributors",
    offerTrack: "web",
    highlights: [
      "Zero per-user monthly SaaS licensing fees",
      "Role-based Admin, Manager & Staff permissions",
      "Auto-capture website, Meta Ads & WhatsApp leads",
      "Invoices, follow-up alerts & live profit dashboards",
    ],
    deliverables: [
      {
        title: "Sales Pipeline & Lead Management",
        detail: "Track every lead from Meta Ads, website forms, and calls with assignment rules, follow-up reminders, and conversion rates.",
      },
      {
        title: "Client, Project & Staff Portals",
        detail: "Give clients transparent deliverable tracking and staff their own task views with secure role-based login.",
      },
      {
        title: "Invoicing, Inventory & HR Modules",
        detail: "Generate GST/custom invoices, track partial payments, manage stock movements, and monitor branch profitability.",
      },
      {
        title: "WhatsApp, Email & AI Automations",
        detail: "Automatic welcome messages, instant lead alerts, payment reminders, and daily executive summary reports.",
      },
    ],
    process: [
      {
        step: "01",
        title: "Workflow Mapping",
        detail: "Shadow your real daily workflow (sales → delivery → billing) to cut unnecessary complexity and automate bottlenecks.",
      },
      {
        step: "02",
        title: "Database & Role-Based Build",
        detail: "Architect secure PostgreSQL tables with row-level permissions, audit logs, and fast responsive dashboards.",
      },
      {
        step: "03",
        title: "Migration, Training & Ownership",
        detail: "Import existing Excel/CSV data safely, train your team via recorded walkthroughs, and hand over full code ownership.",
      },
    ],
    faqs: [
      {
        q: "Why build a custom CRM instead of buying HubSpot or Zoho?",
        a: "SaaS tools charge steep monthly per-user fees and force your staff to work around rigid pipelines. A custom CRM matches your exact Pakistani/UK workflow, connects directly to WhatsApp & local payments, and you own it outright.",
      },
      {
        q: "Can it automatically pull leads from Facebook & Instagram Ads?",
        a: "Yes. We connect website forms and Meta Lead Ads directly into your CRM inbox with instant email/WhatsApp alerts so zero leads go cold.",
      },
      {
        q: "Is our business data secure?",
        a: "Yes. Every system uses encrypted connections, hashed passwords, role-based access control, audit logs, and automated daily backups.",
      },
    ],
  },
};

export const CITY_SEO_PAGE_LIST: CitySeoPageData[] = Object.values(CITY_SEO_PAGES);
