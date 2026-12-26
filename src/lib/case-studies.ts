export type CaseStudyMetric = {
  label: string;
  value: string;
};

export type CaseStudy = {
  id: string;
  name: string;
  category: "ecommerce" | "software" | "realestate" | "marketing" | "graphics" | "web";
  categoryLabel: string;
  industry: string;
  image: string;
  imageAlt: string;
  challenge: string;
  whatWeBuilt: string;
  capabilities: string[];
  businessValue: string;
  metrics: CaseStudyMetric[];
  techStack: string[];
  liveStatus: string;
  lastModified: string;
};

export const portfolioProjects: CaseStudy[] = [
  {
    id: "timera-luxury",
    name: "Timera Luxury Horology",
    category: "ecommerce",
    categoryLabel: "E-Commerce",
    industry: "Luxury Retail & Watches",
    image: "/portfolio/web/2.webp",
    imageAlt: "Timera luxury watch showcase and digital store interface",
    challenge:
      "A high-end timepiece brand needed a digital flagship experience matching the craftsmanship of luxury Swiss and Japanese watchmaking. The existing template was slow, lacked mobile finesse, and experienced high checkout abandonment.",
    whatWeBuilt:
      "Engineered a bespoke luxury storefront with custom dark-mode aesthetics, high-resolution macro product inspection, frictionless currency switching, and automated VIP client retention sequences.",
    capabilities: [
      "Custom responsive design system with dark luxury styling",
      "Macro-zoom product gallery with spec comparison",
      "Klaviyo post-purchase and VIP collector sequences",
      "Sub-1.5 second mobile load time across international regions",
    ],
    businessValue:
      "Elevated perceived brand value, increased international checkout completions, and enabled direct concierge orders via WhatsApp integration.",
    metrics: [
      { label: "Mobile Load Time", value: "< 1.5s" },
      { label: "Checkout Flow", value: "Global Multi-Currency" },
      { label: "VIP Retention", value: "Automated Klaviyo" },
    ],
    techStack: ["Shopify Plus", "Liquid", "Tailwind CSS", "JavaScript", "Klaviyo"],
    liveStatus: "Active Storefront",
    lastModified: "2026-12-26",
  },
  {
    id: "wa-crm-enterprise",
    name: "WhatsApp Enterprise Sales CRM",
    category: "software",
    categoryLabel: "Business Management",
    industry: "B2B Sales & Real Estate",
    image: "/portfolio/web/3.webp",
    imageAlt: "WhatsApp CRM management portal and customer communication pipeline",
    challenge:
      "A high-volume commercial real estate and service agency was losing dozens of inquiries every week because sales representatives manually shared leads in informal group chats with zero status tracking or accountability.",
    whatWeBuilt:
      "Developed a centralized multi-tenant CRM integrating directly with the official Meta WhatsApp Cloud API. Incoming leads are automatically parsed, qualified, and routed to available sales reps within 30 seconds with automatic follow-up reminders.",
    capabilities: [
      "Official WhatsApp Cloud API bidirectional sync",
      "Automated lead qualification and round-robin agent routing",
      "Kanban deal pipeline tracking with stage transition audit logs",
      "Executive reporting dashboard tracking response time and closure rates",
    ],
    businessValue:
      "Cut average first-response time from 4 hours down to under 2 minutes, preventing lead leakage and giving management 100% visibility over sales pipeline.",
    metrics: [
      { label: "First Response", value: "4h → < 2m" },
      { label: "Lead Routing", value: "30s Automated" },
      { label: "Pipeline Visibility", value: "100% Tracked" },
    ],
    techStack: ["Node.js", "React", "PostgreSQL", "WhatsApp Cloud API", "Redis", "Docker"],
    liveStatus: "Production Software",
    lastModified: "2026-12-26",
  },
  {
    id: "lumiere-lashes",
    name: "Lumière Beauty & Lashes",
    category: "ecommerce",
    categoryLabel: "E-Commerce",
    industry: "Cosmetics & Beauty Retail",
    image: "/portfolio/web/8.webp",
    imageAlt: "Lumière beauty e-commerce storefront and cosmetics catalog",
    challenge:
      "An expanding beauty brand struggled with high paid ad acquisition costs and low repeat order volume. Their mobile storefront took over 4 seconds to load on mobile data, losing customers before they could explore product bundles.",
    whatWeBuilt:
      "Redesigned and rebuilt their storefront around mobile-first conversion principles: instant bundle builders, video testimonial embeds, one-click cart recovery, and targeted Meta Ads acquisition funnels.",
    capabilities: [
      "Dynamic bundle and volume-discount builder",
      "High-speed mobile checkout flow with Apple Pay & Google Pay",
      "Automated SMS and email abandoned cart recovery flows",
      "Audience-segmented Meta Ads creative testing engine",
    ],
    businessValue:
      "Significantly improved mobile conversion rates and recovered an average of 14% of abandoned checkouts automatically every week.",
    metrics: [
      { label: "Cart Recovery", value: "14% / week" },
      { label: "Mobile Checkout", value: "Apple / Google Pay" },
      { label: "Store Speed", value: "Mobile-First" },
    ],
    techStack: ["Shopify", "Tailwind CSS", "Klaviyo", "Meta Ads Manager", "GA4"],
    liveStatus: "Active Storefront",
    lastModified: "2026-12-26",
  },
  {
    id: "travel-erp-system",
    name: "Travel & Tour Operations ERP",
    category: "software",
    categoryLabel: "Business Management",
    industry: "Travel, Tourism & Hospitality",
    image: "/portfolio/web/6.webp",
    imageAlt: "Travel ERP booking engine and passenger management dashboard",
    challenge:
      "A regional travel management company managed flight reservations, hotel vouchers, and passenger itineraries across disconnected spreadsheets, resulting in frequent booking errors and delayed customer quotes.",
    whatWeBuilt:
      "Engineered an integrated operations ERP combining inventory management, automated quotation generation, passenger visa document storage, and automated invoice PDF creation.",
    capabilities: [
      "Automated passenger booking itinerary builder",
      "Multi-currency costing and margin calculation engine",
      "Role-based staff permissions for agents vs accountants",
      "Automated WhatsApp trip reminders and itinerary sharing",
    ],
    businessValue:
      "Reduced quotation preparation time from 45 minutes down to 3 minutes, while completely eliminating manual data re-entry across booking and billing.",
    metrics: [
      { label: "Quote Speed", value: "45m → 3m" },
      { label: "Manual Re-Entry", value: "Eliminated" },
      { label: "Multi-Currency", value: "Automated Margins" },
    ],
    techStack: ["Next.js", "TypeScript", "PostgreSQL", "Supabase", "Tailwind CSS"],
    liveStatus: "Internal Enterprise Portal",
    lastModified: "2026-12-26",
  },
  {
    id: "flavor-intelligence",
    name: "Culinary & Restaurant Intelligence Portal",
    category: "software",
    categoryLabel: "Business Management",
    industry: "Food & Beverage / Hospitality",
    image: "/portfolio/web/1.webp",
    imageAlt: "Restaurant POS analytics and culinary inventory management system",
    challenge:
      "A multi-location culinary brand suffered from food wastage, inconsistent recipe portioning, and delayed end-of-day sales reconciliation across branch POS systems.",
    whatWeBuilt:
      "Built a unified cloud management platform tracking raw material inventory, recipe costings, daily sales reconciliation, and digital QR menu ordering for dine-in patrons.",
    capabilities: [
      "Real-time raw material consumption and re-order alerts",
      "Direct QR code table ordering and kitchen display system (KDS)",
      "Daily automated branch revenue and margin reports",
      "Staff shift scheduling and access role control",
    ],
    businessValue:
      "Reduced ingredient waste by 18% in the first quarter and saved branch managers 2 hours of manual spreadsheet bookkeeping every night.",
    metrics: [
      { label: "Waste Reduction", value: "-18% in Q1" },
      { label: "Time Saved", value: "2 hrs / night" },
      { label: "Ordering", value: "QR + KDS Live" },
    ],
    techStack: ["React", "Node.js", "PostgreSQL", "Tailwind CSS", "WebSockets"],
    liveStatus: "Operational System",
    lastModified: "2026-12-26",
  },
  {
    id: "prime-commercial-funnels",
    name: "Prime Commercial Real Estate Funnels",
    category: "realestate",
    categoryLabel: "Real Estate",
    industry: "Commercial Property",
    image: "/portfolio/marketing/1.webp",
    imageAlt: "Commercial property development portfolio and investor acquisition portal",
    challenge:
      "A commercial real estate group was generating large quantities of unqualified inquiries through social ads, overloading their sales desk with tire-kickers who lacked verified capital.",
    whatWeBuilt:
      "Designed and deployed interactive investor landing pages featuring multi-step financial qualification questions (investment timeline, capital ready to deploy, preferred yield), routing only verified investors to the senior sales desk.",
    capabilities: [
      "Interactive yield calculator and commercial brochure download gate",
      "Multi-step qualification questionnaire filtering unverified inquiries",
      "Instant automated SMS and WhatsApp calendar booking for viewing calls",
      "Google Search intent campaigns targeting active commercial property investors",
    ],
    businessValue:
      "Reduced wasted sales calls by over 65% while increasing the ratio of booked viewing calls with verified accredited investors.",
    metrics: [
      { label: "Wasted Calls", value: "-65% Reduced" },
      { label: "Lead Quality", value: "Capital-Verified" },
      { label: "Booking Flow", value: "SMS + WhatsApp" },
    ],
    techStack: ["Next.js", "Google Ads", "Meta Ads", "HubSpot", "Zapier"],
    liveStatus: "Client Acquisition Funnel",
    lastModified: "2026-12-26",
  },
];

export function getCaseStudyBySlug(slug: string): CaseStudy | undefined {
  const clean = slug.trim().toLowerCase();
  return portfolioProjects.find((p) => p.id === clean);
}
