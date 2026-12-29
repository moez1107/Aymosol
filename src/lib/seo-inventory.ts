import { services } from "./services-data";
import { articles, getBlogCategories } from "./blog-data";
import { directors } from "./company-data";
import { portfolioProjects } from "./case-studies";
import { DEFAULT_JOB_OPENINGS } from "./careers-helpers";
import { CITY_SEO_PAGE_LIST } from "./city-seo-pages";

export const SITE_ORIGIN = "https://www.aymo.digital";

/**
 * Cleanly trims a meta description to <= max chars on a word/sentence boundary.
 */
export function clampMetaDescription(text: string | undefined | null, max = 155): string {
  const clean = (text ?? "").replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const sliced = clean.slice(0, max - 1);
  const lastSentence = Math.max(sliced.lastIndexOf(". "), sliced.lastIndexOf("! "), sliced.lastIndexOf("? "));
  if (lastSentence >= 100) {
    return sliced.slice(0, lastSentence + 1).trim();
  }
  const lastSpace = sliced.lastIndexOf(" ");
  const base = (lastSpace > 80 ? sliced.slice(0, lastSpace) : sliced).replace(/[,;:\-–—]+$/, "").trim();
  return `${base}.`;
}

/**
 * Geo-targeted SEO titles (service + city/country) and <=155 char descriptions for core services.
 */
export const SERVICE_SEO_OVERRIDES: Record<string, { title: string; description: string }> = {
  "web-development": {
    title: "Web Development Company in Islamabad | AYMO",
    description:
      "Fast custom websites, web apps, and admin panels built in Islamabad for Pakistan, UK & UAE brands. Conversion-focused engineering with full ownership.",
  },
  "app-development": {
    title: "Mobile App Development Company Pakistan | AYMO",
    description:
      "iOS and Android mobile app development in Pakistan for retail, booking, and SaaS brands. Smooth UX, scalable backends, and App Store launch support.",
  },
  "software-development": {
    title: "Custom Software Development Islamabad | AYMO",
    description:
      "Bespoke web software, client portals, and internal dashboards engineered in Islamabad to replace spreadsheets and streamline business operations.",
  },
  "paid-advertising": {
    title: "Paid Ads & Meta Marketing Agency Islamabad | AYMO",
    description:
      "ROI-focused Google, Meta, and TikTok ads managed from Islamabad. Server-side CAPI tracking, qualified lead funnels, and clear weekly revenue reporting.",
  },
  seo: {
    title: "SEO Services in Islamabad & Pakistan | AYMO",
    description:
      "Technical SEO, local Google Maps rankings, and Core Web Vitals optimization in Islamabad & Pakistan. Turn search intent into consistent client enquiries.",
  },
  "social-media-marketing": {
    title: "Social Media Marketing Agency Islamabad | AYMO",
    description:
      "Platform-native social media strategy, short-form reels, and creative direction in Islamabad that build trust, audience growth, and inbound leads.",
  },
  "content-marketing": {
    title: "Content Marketing Services in Pakistan | AYMO",
    description:
      "SEO-driven blogs, landing pages, and brand authority content written for buyers in Pakistan, UK & UAE to attract traffic and boost conversions.",
  },
  "email-marketing": {
    title: "Email Marketing & Retention Agency Pakistan | AYMO",
    description:
      "Lifecycle email flows, cart recovery, and newsletter automation built to turn one-time buyers into repeat customers across Pakistan, UK & UAE.",
  },
  "ai-automation": {
    title: "AI Automation Agency in Pakistan | AYMO",
    description:
      "Practical WhatsApp, CRM, and workflow AI automation built in Pakistan to cut manual follow-ups, qualify leads faster, and save team hours.",
  },
  "crm-erp": {
    title: "Custom CRM & ERP Development Pakistan | AYMO",
    description:
      "Custom CRM and ERP development in Pakistan uniting sales, inventory, HR, and billing in one secure system built around your exact workflow.",
  },
  "ecommerce-development": {
    title: "E-Commerce Development Company Pakistan | AYMO",
    description:
      "Mobile-first e-commerce stores built in Pakistan with fast checkout, COD & Stripe payments, courier APIs, and Meta/GA4 conversion tracking.",
  },
  "branding-design": {
    title: "Branding & Graphic Design Agency Islamabad | AYMO",
    description:
      "Distinctive brand identity, logos, packaging, and campaign creatives designed in Islamabad to build instant credibility and stand out online.",
  },
  "ui-ux-design": {
    title: "UI/UX & Product Design Agency Pakistan | AYMO",
    description:
      "Clean Figma design systems, wireframes, and interactive prototypes for web apps, SaaS dashboards, and mobile products built to convert users.",
  },
  "shopify-development": {
    title: "Shopify Developers in Pakistan for UK & UAE | AYMO",
    description:
      "Custom Shopify 2.0 stores built in Pakistan for UK, UAE & local brands. Fast Liquid themes, COD & Stripe setup, CAPI tracking, and zero app bloat.",
  },
  "wordpress-development": {
    title: "WordPress Development Company Islamabad | AYMO",
    description:
      "Fast, secure WordPress & WooCommerce websites built in Islamabad with technical SEO, easy visual editing, backups, and full admin ownership.",
  },
};

export function getServiceSeoMeta(service: { slug: string; title: string; summary: string }) {
  const override = SERVICE_SEO_OVERRIDES[service.slug];
  if (override) return override;
  return {
    title: `${service.title} | AYMO`,
    description: clampMetaDescription(service.summary, 155),
  };
}

const DEFAULT_LAST_MODIFIED = "2026-12-25";
const MONTH_NAME_MAP: Record<string, string> = {
  jan: "01",
  january: "01",
  feb: "02",
  february: "02",
  mar: "03",
  march: "03",
  apr: "04",
  april: "04",
  may: "05",
  jun: "06",
  june: "06",
  jul: "07",
  july: "07",
  aug: "08",
  august: "08",
  sep: "09",
  sept: "09",
  september: "09",
  oct: "10",
  october: "10",
  nov: "11",
  november: "11",
  dec: "12",
  december: "12",
};

function isValidIsoCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

/**
 * Normalizes a date string into a strict W3C YYYY-MM-DD date for sitemap <lastmod>.
 */
export function toSitemapIsoDate(
  raw: string | undefined | null,
  fallback: string = DEFAULT_LAST_MODIFIED,
): string {
  const input = (raw ?? "").trim();
  if (!input) return fallback;

  const isoMatch = input.match(/^(\d{4})-(\d{2})-(\d{2})(?:$|T|\s)/);
  if (isoMatch) {
    const y = Number(isoMatch[1]);
    const m = Number(isoMatch[2]);
    const d = Number(isoMatch[3]);
    if (isValidIsoCalendarDate(y, m, d)) {
      return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
    }
  }

  const dmyMatch = input.match(/^(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})$/);
  if (dmyMatch) {
    const day = Number(dmyMatch[1]);
    const monthStr = MONTH_NAME_MAP[dmyMatch[2]!.toLowerCase()];
    const year = Number(dmyMatch[3]);
    if (monthStr && isValidIsoCalendarDate(year, Number(monthStr), day)) {
      return `${year}-${monthStr}-${String(day).padStart(2, "0")}`;
    }
  }

  return fallback;
}

export type PageType =
  | "homepage"
  | "about"
  | "team"
  | "service"
  | "industry"
  | "portfolio"
  | "location"
  | "blog"
  | "resource"
  | "review"
  | "faq"
  | "contact"
  | "legal"
  | "sitemap";

export interface InventoryUrl {
  url: string;
  title: string;
  description: string;
  pageType: PageType;
  parentPath: string;
  canonical: string;
  indexable: boolean;
  includeInSitemap: boolean;
  changefreq: "daily" | "weekly" | "monthly" | "yearly";
  priority: number;
  searchIntent: "informational" | "commercial" | "transactional" | "navigational";
  primaryKeyword: string;
  h1Count: number;
  internalLinksCount: number;
  hasSchema: boolean;
  lastModified: string;
  images?: { loc: string; title: string; alt: string }[];
  notes?: string;
}

export interface AuditIssueItem {
  id: string;
  issueCode: string;
  severity: "critical" | "high" | "medium" | "low";
  affectedUrl: string;
  title: string;
  explanation: string;
  recommendedFix: string;
  suggestedImplementation: string;
  status: "open" | "in_progress" | "resolved" | "ignored";
  detectedAt: string;
}

export interface AuditRecommendation {
  recKey: string;
  priority: "critical" | "high" | "medium" | "low";
  category: "Technical SEO" | "On-Page SEO" | "AEO" | "GEO" | "Local SEO" | "Content";
  affectedUrl: string;
  whatIsWrong: string;
  whyItMatters: string;
  recommendedAction: string;
  suggestedImplementation: string;
  expectedBenefit: string;
  status: "pending" | "in_progress" | "done" | "dismissed";
}

export function buildAbsoluteUrl(pathOrUrl: string, origin = SITE_ORIGIN): string {
  const cleanOrigin = origin.replace(/\/+$/, "");
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const normalizedPath = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  if (normalizedPath === "/") return `${cleanOrigin}/`;
  return `${cleanOrigin}${normalizedPath.replace(/\/+$/, "")}`;
}

export const STATIC_PUBLIC_INVENTORY: InventoryUrl[] = [
  {
    url: "/",
    title: "Digital Marketing & Software Company in Islamabad | AYMO",
    description:
      "Digital marketing, SEO, web & custom software agency in Islamabad helping businesses across Pakistan, UK & UAE grow leads, sales, and automation.",
    pageType: "homepage",
    parentPath: "/",
    canonical: buildAbsoluteUrl("/"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "weekly",
    priority: 1.0,
    searchIntent: "commercial",
    primaryKeyword: "digital marketing agency in islamabad",
    h1Count: 1,
    internalLinksCount: 12,
    hasSchema: true,
    lastModified: "2026-12-29",
    images: [
      {
        loc: `${SITE_ORIGIN}/aymo-logo.png`,
        title: "AYMO Logo",
        alt: "AYMO digital marketing and software company logo",
      },
    ],
  },
  {
    url: "/about",
    title: "About AYMO — Digital Agency in Islamabad",
    description:
      "Learn how AYMO in Islamabad unites software engineering, SEO, and paid marketing with direct founder accountability across Pakistan, UK & UAE.",
    pageType: "about",
    parentPath: "/",
    canonical: buildAbsoluteUrl("/about"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "monthly",
    priority: 0.8,
    searchIntent: "navigational",
    primaryKeyword: "about aymo digital",
    h1Count: 1,
    internalLinksCount: 6,
    hasSchema: true,
    lastModified: "2026-12-25",
  },
  {
    url: "/directors",
    title: "Leadership & Directors — AYMO",
    description:
      "Meet AYMO's founders and leadership team guiding technical architecture, creative direction, and commercial accountability.",
    pageType: "team",
    parentPath: "/about",
    canonical: buildAbsoluteUrl("/directors"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "monthly",
    priority: 0.7,
    searchIntent: "navigational",
    primaryKeyword: "aymo leadership team",
    h1Count: 1,
    internalLinksCount: 5,
    hasSchema: true,
    lastModified: "2026-12-25",
    images: directors.map((d) => ({
      loc: buildAbsoluteUrl(d.image),
      title: d.name,
      alt: `${d.name}, ${d.role} at AYMO`,
    })),
  },
  {
    url: "/team",
    title: "Our Team — Engineers, Marketers & Designers | AYMO",
    description:
      "Explore the specialists behind AYMO's web platforms, mobile apps, technical SEO, paid acquisition, and conversion design.",
    pageType: "team",
    parentPath: "/about",
    canonical: buildAbsoluteUrl("/team"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "monthly",
    priority: 0.7,
    searchIntent: "navigational",
    primaryKeyword: "aymo specialist team",
    h1Count: 1,
    internalLinksCount: 5,
    hasSchema: true,
    lastModified: "2026-12-25",
  },
  {
    url: "/services",
    title: "Services — Marketing, Web, Software & AI Automation | AYMO",
    description:
      "Explore AYMO's 9 practical digital services across SEO, paid ads, custom web platforms, mobile apps, CRM software, and automation.",
    pageType: "service",
    parentPath: "/",
    canonical: buildAbsoluteUrl("/services"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "weekly",
    priority: 0.9,
    searchIntent: "commercial",
    primaryKeyword: "digital marketing and web development services",
    h1Count: 1,
    internalLinksCount: 11,
    hasSchema: true,
    lastModified: "2026-12-25",
  },
  {
    url: "/pricing",
    title: "Website Price in Pakistan & Digital Rates | AYMO",
    description:
      "Transparent website price in Pakistan, SEO, Shopify & custom software quotes in PKR and USDT. Message us for a scoped estimate on WhatsApp.",
    pageType: "service",
    parentPath: "/",
    canonical: buildAbsoluteUrl("/pricing"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "weekly",
    priority: 0.9,
    searchIntent: "commercial",
    primaryKeyword: "website price in pakistan",
    h1Count: 1,
    internalLinksCount: 12,
    hasSchema: true,
    lastModified: "2026-12-29",
  },
  {
    url: "/packages",
    title: "Packages & Bundles — Complete Growth Plans | AYMO",
    description:
      "Bundle SEO, paid ads, web development, e-commerce, and AI automation into one AYMO growth package with transparent savings.",
    pageType: "service",
    parentPath: "/pricing",
    canonical: buildAbsoluteUrl("/packages"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "weekly",
    priority: 0.9,
    searchIntent: "commercial",
    primaryKeyword: "digital marketing and web development packages",
    h1Count: 1,
    internalLinksCount: 10,
    hasSchema: true,
    lastModified: "2026-12-29",
  },
  {
    url: "/industries",
    title: "Industries We Serve in Pakistan & UK | AYMO",
    description:
      "Tailored SEO, websites, and CRM systems for e-commerce, real estate, healthcare, logistics, education, and B2B brands in Pakistan & UK.",
    pageType: "industry",
    parentPath: "/services",
    canonical: buildAbsoluteUrl("/industries"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "monthly",
    priority: 0.8,
    searchIntent: "commercial",
    primaryKeyword: "digital agency for industries",
    h1Count: 1,
    internalLinksCount: 6,
    hasSchema: true,
    lastModified: "2026-12-25",
  },
  {
    url: "/work",
    title: "Portfolio & Case Studies — Real Client Outcomes | AYMO",
    description:
      "Review real web platforms, SaaS dashboards, brand systems, and performance campaigns engineered by AYMO.",
    pageType: "portfolio",
    parentPath: "/",
    canonical: buildAbsoluteUrl("/work"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "weekly",
    priority: 0.9,
    searchIntent: "commercial",
    primaryKeyword: "aymo portfolio case studies",
    h1Count: 1,
    internalLinksCount: 7,
    hasSchema: true,
    lastModified: "2026-12-25",
  },
  {
    url: "/locations",
    title: "Locations & Service Areas — AYMO",
    description:
      "View AYMO's verified operational offices and regional service coverage across Pakistan, the UK, and international markets.",
    pageType: "location",
    parentPath: "/",
    canonical: buildAbsoluteUrl("/locations"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "monthly",
    priority: 0.7,
    searchIntent: "navigational",
    primaryKeyword: "aymo locations service areas",
    h1Count: 1,
    internalLinksCount: 4,
    hasSchema: true,
    lastModified: "2026-12-25",
    notes: "Only verified operational locations are listed as official branches.",
  },
  {
    url: "/blog",
    title: "Blog & Practical Growth Insights | AYMO",
    description:
      "Actionable guides on SEO, paid media ROAS, web performance, lead generation funnels, and e-commerce scaling.",
    pageType: "blog",
    parentPath: "/",
    canonical: buildAbsoluteUrl("/blog"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "weekly",
    priority: 0.8,
    searchIntent: "informational",
    primaryKeyword: "digital growth and seo blog",
    h1Count: 1,
    internalLinksCount: 6,
    hasSchema: true,
    lastModified: "2026-12-25",
  },
  {
    url: "/resources",
    title: "Resources Hub — Guides, Playbooks & Tools | AYMO",
    description:
      "Explore AYMO's organized library of growth guides, topic archives, service frameworks, FAQs, and directory resources.",
    pageType: "resource",
    parentPath: "/",
    canonical: buildAbsoluteUrl("/resources"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "weekly",
    priority: 0.8,
    searchIntent: "informational",
    primaryKeyword: "digital marketing and seo resources",
    h1Count: 1,
    internalLinksCount: 10,
    hasSchema: true,
    lastModified: "2026-12-25",
  },
  {
    url: "/guides",
    title: "Growth Guides & Playbooks | AYMO",
    description:
      "Step-by-step operational playbooks covering ROAS auditing, real estate funnels, site speed, and e-commerce scaling.",
    pageType: "resource",
    parentPath: "/resources",
    canonical: buildAbsoluteUrl("/guides"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "monthly",
    priority: 0.8,
    searchIntent: "informational",
    primaryKeyword: "digital growth playbooks",
    h1Count: 1,
    internalLinksCount: 8,
    hasSchema: true,
    lastModified: "2026-12-25",
  },
  {
    url: "/reviews",
    title: "Client Reviews & Testimonials | AYMO",
    description:
      "Verified client feedback published directly from AYMO's review records—no fabricated ratings or fake testimonials.",
    pageType: "review",
    parentPath: "/about",
    canonical: buildAbsoluteUrl("/reviews"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "monthly",
    priority: 0.75,
    searchIntent: "commercial",
    primaryKeyword: "aymo client reviews",
    h1Count: 1,
    internalLinksCount: 4,
    hasSchema: true,
    lastModified: "2026-12-25",
  },
  {
    url: "/faq",
    title: "Frequently Asked Questions — Working With AYMO",
    description:
      "Direct answers on AYMO's services, project timelines, pricing approach, asset ownership, reporting, and ongoing support.",
    pageType: "faq",
    parentPath: "/",
    canonical: buildAbsoluteUrl("/faq"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "monthly",
    priority: 0.7,
    searchIntent: "informational",
    primaryKeyword: "aymo faq questions",
    h1Count: 1,
    internalLinksCount: 5,
    hasSchema: true,
    lastModified: "2026-12-25",
  },
  {
    url: "/contact",
    title: "Contact AYMO — Discuss Your Business Goals",
    description:
      "Book a consultation or send a project enquiry directly to AYMO's engineering and growth team.",
    pageType: "contact",
    parentPath: "/",
    canonical: buildAbsoluteUrl("/contact"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "monthly",
    priority: 0.8,
    searchIntent: "transactional",
    primaryKeyword: "contact aymo digital",
    h1Count: 1,
    internalLinksCount: 5,
    hasSchema: true,
    lastModified: "2026-12-25",
  },
  {
    url: "/sitemap",
    title: "HTML Sitemap — All Public Pages | AYMO",
    description: "Browse the organized directory of all verified, public pages on AYMO.",
    pageType: "sitemap",
    parentPath: "/",
    canonical: buildAbsoluteUrl("/sitemap"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "monthly",
    priority: 0.4,
    searchIntent: "navigational",
    primaryKeyword: "aymo sitemap",
    h1Count: 1,
    internalLinksCount: 20,
    hasSchema: true,
    lastModified: "2026-12-25",
  },
  {
    url: "/privacy",
    title: "Privacy Policy — AYMO",
    description: "How AYMO collects, uses, protects, and retains personal data submitted on our website.",
    pageType: "legal",
    parentPath: "/",
    canonical: buildAbsoluteUrl("/privacy"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "yearly",
    priority: 0.3,
    searchIntent: "navigational",
    primaryKeyword: "aymo privacy policy",
    h1Count: 1,
    internalLinksCount: 3,
    hasSchema: true,
    lastModified: "2026-12-25",
  },
  {
    url: "/terms",
    title: "Terms & Conditions — AYMO",
    description: "Terms governing website usage, project engagements, deliverables, and intellectual property at AYMO.",
    pageType: "legal",
    parentPath: "/",
    canonical: buildAbsoluteUrl("/terms"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "yearly",
    priority: 0.3,
    searchIntent: "navigational",
    primaryKeyword: "aymo terms and conditions",
    h1Count: 1,
    internalLinksCount: 3,
    hasSchema: true,
    lastModified: "2026-12-25",
  },
  {
    url: "/cookie-policy",
    title: "Cookie Policy — AYMO",
    description: "Details on essential, analytics, and preference cookies used by AYMO and how to manage consent.",
    pageType: "legal",
    parentPath: "/",
    canonical: buildAbsoluteUrl("/cookie-policy"),
    indexable: true,
    includeInSitemap: true,
    changefreq: "yearly",
    priority: 0.3,
    searchIntent: "navigational",
    primaryKeyword: "aymo cookie policy",
    h1Count: 1,
    internalLinksCount: 3,
    hasSchema: true,
    lastModified: "2026-12-25",
  },
];

export function getFullPublicUrlInventory(
  verifiedLocations: { slug: string; name: string; description?: string; city?: string }[] = [],
): InventoryUrl[] {
  const serviceUrls: InventoryUrl[] = services.map((s) => {
    const seo = getServiceSeoMeta({ slug: s.slug, title: s.title, summary: s.summary });
    return {
      url: `/services/${s.slug}`,
      title: seo.title,
      description: clampMetaDescription(seo.description, 155),
      pageType: "service",
      parentPath: "/services",
      canonical: buildAbsoluteUrl(`/services/${s.slug}`),
      indexable: true,
      includeInSitemap: true,
      changefreq: "monthly",
      priority: 0.85,
      searchIntent: "commercial",
      primaryKeyword: s.title.toLowerCase(),
      h1Count: 1,
      internalLinksCount: 5,
      hasSchema: true,
      lastModified: "2026-12-29",
      ...(s.image
        ? { images: [{ loc: buildAbsoluteUrl(s.image), title: s.title, alt: s.imageAlt || s.title }] }
        : {}),
    };
  });

  const directorUrls: InventoryUrl[] = directors.map((d) => ({
    url: `/directors/${d.slug}`,
    title: `${d.name} — ${d.role} | AYMO`,
    description: clampMetaDescription(d.shortBio, 155),
    pageType: "team",
    parentPath: "/directors",
    canonical: buildAbsoluteUrl(`/directors/${d.slug}`),
    indexable: true,
    includeInSitemap: true,
    changefreq: "monthly",
    priority: 0.65,
    searchIntent: "navigational",
    primaryKeyword: d.name.toLowerCase(),
    h1Count: 1,
    internalLinksCount: 4,
    hasSchema: true,
    lastModified: "2026-12-25",
    images: [{ loc: buildAbsoluteUrl(d.image), title: d.name, alt: `${d.name}, ${d.role}` }],
  }));

  const blogUrls: InventoryUrl[] = articles.map((a) => ({
    url: `/blog/${a.slug}`,
    title: `${a.title} | AYMO`,
    description: clampMetaDescription(a.metaDescription || a.summary, 155),
    pageType: "blog",
    parentPath: "/blog",
    canonical: buildAbsoluteUrl(`/blog/${a.slug}`),
    indexable: true,
    includeInSitemap: true,
    changefreq: "monthly",
    priority: 0.75,
    searchIntent: "informational",
    primaryKeyword: a.category.toLowerCase(),
    h1Count: 1,
    internalLinksCount: 4,
    hasSchema: true,
    lastModified: toSitemapIsoDate(a.isoDate || a.date),
    ...(a.image
      ? { images: [{ loc: buildAbsoluteUrl(a.image), title: a.title, alt: a.imageAlt || a.title }] }
      : {}),
  }));

  const locationUrls: InventoryUrl[] = verifiedLocations.map((loc) => ({
    url: `/locations/${loc.slug}`,
    title: `${loc.name} | AYMO`,
    description: loc.description || `AYMO verified operational location in ${loc.city || loc.name}.`,
    pageType: "location",
    parentPath: "/locations",
    canonical: buildAbsoluteUrl(`/locations/${loc.slug}`),
    indexable: true,
    includeInSitemap: true,
    changefreq: "monthly",
    priority: 0.7,
    searchIntent: "commercial",
    primaryKeyword: `aymo ${loc.city || loc.name}`.toLowerCase(),
    h1Count: 1,
    internalLinksCount: 4,
    hasSchema: true,
    lastModified: "2026-12-25",
  }));

  const blogCategoryUrls: InventoryUrl[] = getBlogCategories(articles).map((cat) => ({
    url: `/blog/category/${cat.slug}`,
    title: `${cat.name} Guides & Articles | AYMO`,
    description: cat.description,
    pageType: "blog",
    parentPath: "/blog",
    canonical: buildAbsoluteUrl(`/blog/category/${cat.slug}`),
    indexable: true,
    includeInSitemap: true,
    changefreq: "weekly",
    priority: 0.7,
    searchIntent: "informational",
    primaryKeyword: cat.name.toLowerCase(),
    h1Count: 1,
    internalLinksCount: 5,
    hasSchema: true,
    lastModified: "2026-12-25",
  }));

  const caseStudyUrls: InventoryUrl[] = portfolioProjects.map((study) => ({
    url: `/work/${study.id}`,
    title: `${study.name} Case Study | AYMO`,
    description: study.businessValue,
    pageType: "portfolio",
    parentPath: "/work",
    canonical: buildAbsoluteUrl(`/work/${study.id}`),
    indexable: true,
    includeInSitemap: true,
    changefreq: "monthly",
    priority: 0.8,
    searchIntent: "commercial",
    primaryKeyword: `${study.categoryLabel.toLowerCase()} case study`,
    h1Count: 1,
    internalLinksCount: 5,
    hasSchema: true,
    lastModified: toSitemapIsoDate(study.lastModified),
    images: [{ loc: buildAbsoluteUrl(study.image), title: study.name, alt: study.imageAlt }],
  }));

  const toolUrls: InventoryUrl[] = [
    {
      url: "/roi-calculator",
      title: "Interactive ROI & Growth Calculator | AYMO",
      description:
        "Estimate monthly clicks, qualified leads, new customers, projected revenue, and ROAS across Meta Ads, Google Ads, SEO, and full-stack growth.",
      pageType: "resource",
      parentPath: "/",
      canonical: buildAbsoluteUrl("/roi-calculator"),
      indexable: true,
      includeInSitemap: true,
      changefreq: "monthly",
      priority: 0.85,
      searchIntent: "commercial",
      primaryKeyword: "marketing roi calculator",
      h1Count: 1,
      internalLinksCount: 4,
      hasSchema: true,
      lastModified: "2026-12-26",
    },
    {
      url: "/free-audit",
      title: "Free Website SEO & Speed Audit Tool | AYMO",
      description:
        "Scan any domain instantly for SEO, page speed, meta tags, and mobile UX issues and receive your full prioritized fix plan.",
      pageType: "resource",
      parentPath: "/",
      canonical: buildAbsoluteUrl("/free-audit"),
      indexable: true,
      includeInSitemap: true,
      changefreq: "weekly",
      priority: 0.9,
      searchIntent: "commercial",
      primaryKeyword: "free website seo audit",
      h1Count: 1,
      internalLinksCount: 5,
      hasSchema: true,
      lastModified: "2026-12-26",
    },
    {
      url: "/book",
      title: "Book a Free Strategy Call — Real-Time Calendar | AYMO",
      description:
        "Reserve a live 30-minute discovery slot and receive an instant HD video meeting link and calendar invite.",
      pageType: "contact",
      parentPath: "/",
      canonical: buildAbsoluteUrl("/book"),
      indexable: true,
      includeInSitemap: true,
      changefreq: "weekly",
      priority: 0.9,
      searchIntent: "transactional",
      primaryKeyword: "book digital agency strategy call",
      h1Count: 1,
      internalLinksCount: 5,
      hasSchema: true,
      lastModified: "2026-12-26",
    },
    {
      url: "/portal-demo",
      title: "Live Client Portal Demo — No Login Required | AYMO",
      description:
        "Experience how AYMO Digital delivers projects with live task approvals, milestone sign-offs, delivery chat, and verified receipts.",
      pageType: "resource",
      parentPath: "/",
      canonical: buildAbsoluteUrl("/portal-demo"),
      indexable: true,
      includeInSitemap: true,
      changefreq: "weekly",
      priority: 0.9,
      searchIntent: "commercial",
      primaryKeyword: "digital agency client portal demo",
      h1Count: 1,
      internalLinksCount: 4,
      hasSchema: true,
      lastModified: "2026-12-26",
    },
    {
      url: "/guarantee",
      title: "Zero Lock-In & Kill-Switch Guarantee | AYMO Digital",
      description:
        "Public read-only contract specimen: Day-1 code & domain ownership, milestone-only billing, kill-switch exit protection, and response SLA.",
      pageType: "resource",
      parentPath: "/",
      canonical: buildAbsoluteUrl("/guarantee"),
      indexable: true,
      includeInSitemap: true,
      changefreq: "monthly",
      priority: 0.85,
      searchIntent: "commercial",
      primaryKeyword: "agency day 1 ownership kill switch guarantee",
      h1Count: 1,
      internalLinksCount: 4,
      hasSchema: true,
      lastModified: "2026-12-26",
    },
    {
      url: "/scope",
      title: "Project Scope & Week-by-Week Roadmap Builder | AYMO",
      description:
        "Generate an honest project scope, milestone roadmap, and shareable brief cleanly separated for Pakistan (PKR) and UK/US (GBP).",
      pageType: "resource",
      parentPath: "/",
      canonical: buildAbsoluteUrl("/scope"),
      indexable: true,
      includeInSitemap: true,
      changefreq: "weekly",
      priority: 0.9,
      searchIntent: "commercial",
      primaryKeyword: "website project scope roadmap calculator",
      h1Count: 1,
      internalLinksCount: 4,
      hasSchema: true,
      lastModified: "2026-12-26",
    },
    {
      url: "/proof",
      title: "Live Delivery & Operational Proof Ledger | AYMO Digital",
      description:
        "Real operational transparency: current onboarding capacity, response SLA commitment, and PK vs UK/US delivery operations.",
      pageType: "resource",
      parentPath: "/",
      canonical: buildAbsoluteUrl("/proof"),
      indexable: true,
      includeInSitemap: true,
      changefreq: "weekly",
      priority: 0.85,
      searchIntent: "commercial",
      primaryKeyword: "digital agency delivery transparency sla",
      h1Count: 1,
      internalLinksCount: 4,
      hasSchema: true,
      lastModified: "2026-12-26",
    },
    {
      url: "/careers",
      title: "Careers & Open Positions — Join AYMO Digital",
      description:
        "Explore open engineering, performance marketing, SEO, and design roles at AYMO Digital. Apply directly with your portfolio and CV.",
      pageType: "about",
      parentPath: "/about",
      canonical: buildAbsoluteUrl("/careers"),
      indexable: true,
      includeInSitemap: true,
      changefreq: "weekly",
      priority: 0.8,
      searchIntent: "informational",
      primaryKeyword: "aymo digital careers jobs pakistan",
      h1Count: 1,
      internalLinksCount: 3,
      hasSchema: true,
      lastModified: "2026-12-27",
    },
    {
      url: "/landing-page",
      title: "5-in-1 Restaurant OS — Ordering Site, POS & QR | AYMO",
      description:
        "Stop paying 25–30% delivery app fees. Run branded ordering, cloud POS, KDS, rider dispatch, and QR dine-in from one restaurant dashboard.",
      pageType: "service",
      parentPath: "/",
      canonical: buildAbsoluteUrl("/landing-page"),
      indexable: true,
      includeInSitemap: true,
      changefreq: "weekly",
      priority: 0.9,
      searchIntent: "transactional",
      primaryKeyword: "5 in 1 restaurant pos ordering system pakistan",
      h1Count: 1,
      internalLinksCount: 4,
      hasSchema: true,
      lastModified: "2026-12-27",
    },
    {
      url: "/offer",
      title: "Get More Leads With AYMO Digital | Free Strategy Call",
      description:
        "Distraction-free project planning for Websites, Shopify, SEO, and Meta Ads in Islamabad, Pakistan, UK & UAE. Transparent timelines and full ownership.",
      pageType: "service",
      parentPath: "/",
      canonical: buildAbsoluteUrl("/offer"),
      indexable: true,
      includeInSitemap: true,
      changefreq: "weekly",
      priority: 0.9,
      searchIntent: "transactional",
      primaryKeyword: "digital marketing agency islamabad quote",
      h1Count: 1,
      internalLinksCount: 6,
      hasSchema: true,
      lastModified: "2026-12-29",
    },
    ...CITY_SEO_PAGE_LIST.map((p) => ({
      url: `/${p.slug}`,
      title: p.title,
      description: clampMetaDescription(p.description, 155),
      pageType: "service" as const,
      parentPath: "/services",
      canonical: buildAbsoluteUrl(`/${p.slug}`),
      indexable: true,
      includeInSitemap: true,
      changefreq: "weekly" as const,
      priority: 0.92,
      searchIntent: "commercial" as const,
      primaryKeyword: p.primaryKeyword,
      h1Count: 1,
      internalLinksCount: 6,
      hasSchema: true,
      lastModified: "2026-12-29",
    })),
  ];

  const careerJobUrls: InventoryUrl[] = DEFAULT_JOB_OPENINGS.filter((j) => j.status === "open").map((j) => ({
    url: `/careers/${j.slug}`,
    title: `${j.title} — Careers | AYMO Digital`,
    description: clampMetaDescription(j.summary, 155),
    pageType: "about",
    parentPath: "/careers",
    canonical: buildAbsoluteUrl(`/careers/${j.slug}`),
    indexable: true,
    includeInSitemap: true,
    changefreq: "weekly",
    priority: 0.75,
    searchIntent: "informational",
    primaryKeyword: j.title.toLowerCase(),
    h1Count: 1,
    internalLinksCount: 3,
    hasSchema: true,
    lastModified: toSitemapIsoDate(j.updatedAt),
  }));

  return [
    ...STATIC_PUBLIC_INVENTORY,
    ...toolUrls,
    ...serviceUrls,
    ...caseStudyUrls,
    ...directorUrls,
    ...blogCategoryUrls,
    ...blogUrls,
    ...locationUrls,
    ...careerJobUrls,
  ];
}

/**
 * Deterministic technical SEO audit over the live URL inventory + location/brand state.
 * Never fabricates traffic, rankings, or crawl claims.
 */
export function runDeterministicSeoAudit(options: {
  inventory: InventoryUrl[];
  pendingLocationCount: number;
  verifiedLocationCount: number;
  hasContactEmail: boolean;
  hasContactPhone: boolean;
  socialProfilesCount?: number;
  gscConnected: boolean;
  bingConnected: boolean;
}): {
  healthScore: number;
  issues: AuditIssueItem[];
  recommendations: AuditRecommendation[];
} {
  const now = new Date().toISOString();
  const issues: AuditIssueItem[] = [];
  const recommendations: AuditRecommendation[] = [];

  const titleCounts = new Map<string, string[]>();
  const descCounts = new Map<string, string[]>();
  const keywordCounts = new Map<string, string[]>();

  for (const page of options.inventory) {
    if (!page.title?.trim()) {
      issues.push({
        id: `missing-title-${page.url}`,
        issueCode: "MISSING_TITLE",
        severity: "critical",
        affectedUrl: page.url,
        title: "Missing page title",
        explanation: "Pages without a unique <title> tag lose search snippet control and ranking relevance.",
        recommendedFix: "Add a unique 30–60 character title aligned to the primary search intent.",
        suggestedImplementation: "Update head().meta title or Page SEO record in /admin/seo.",
        status: "open",
        detectedAt: now,
      });
    } else if (page.title.length > 68) {
      issues.push({
        id: `long-title-${page.url}`,
        issueCode: "TITLE_TOO_LONG",
        severity: "low",
        affectedUrl: page.url,
        title: `Title exceeds recommended length (${page.title.length} chars)`,
        explanation: "Titles longer than ~60 characters are frequently truncated in search results.",
        recommendedFix: "Trim the title to 45–60 characters while keeping the primary topic first.",
        suggestedImplementation: "Edit meta_title in /admin/seo for this URL.",
        status: "open",
        detectedAt: now,
      });
    }

    if (!page.description?.trim()) {
      issues.push({
        id: `missing-desc-${page.url}`,
        issueCode: "MISSING_DESCRIPTION",
        severity: "high",
        affectedUrl: page.url,
        title: "Missing meta description",
        explanation: "Missing descriptions force search engines to auto-extract random body text.",
        recommendedFix: "Write a clear 120–160 character summary with a natural call to action.",
        suggestedImplementation: "Update meta_description in /admin/seo.",
        status: "open",
        detectedAt: now,
      });
    } else if (page.description.length > 170) {
      issues.push({
        id: `long-desc-${page.url}`,
        issueCode: "DESCRIPTION_TOO_LONG",
        severity: "low",
        affectedUrl: page.url,
        title: `Meta description too long (${page.description.length} chars)`,
        explanation: "Descriptions over ~160 characters may get cut off mid-sentence on desktop/mobile SERPs.",
        recommendedFix: "Tighten copy to 130–158 characters.",
        suggestedImplementation: "Update meta_description in /admin/seo.",
        status: "open",
        detectedAt: now,
      });
    } else if (page.description.trim().length < 60) {
      issues.push({
        id: `short-desc-${page.url}`,
        issueCode: "DESCRIPTION_TOO_SHORT",
        severity: "low",
        affectedUrl: page.url,
        title: `Meta description is brief (${page.description.trim().length} chars)`,
        explanation: "Very short descriptions miss context that helps users and search engines evaluate the page.",
        recommendedFix: "Expand to 110–158 concise, factual characters.",
        suggestedImplementation: "Update meta_description in /admin/seo/pages.",
        status: "open",
        detectedAt: now,
      });
    }

    if (page.indexable && page.internalLinksCount === 0 && page.url !== "/") {
      issues.push({
        id: `orphan-${page.url}`,
        issueCode: "ORPHAN_PAGE",
        severity: "high",
        affectedUrl: page.url,
        title: "Potential orphan page (0 internal links recorded)",
        explanation: "Pages with zero internal links are harder for users and crawlers to discover.",
        recommendedFix: "Link this page from navigation, hubs, footer, or related guides.",
        suggestedImplementation: "Review Internal Link Map in /admin/seo/content.",
        status: "open",
        detectedAt: now,
      });
    }

    if (!page.canonical?.startsWith("https://")) {
      issues.push({
        id: `bad-canonical-${page.url}`,
        issueCode: "NON_ABSOLUTE_CANONICAL",
        severity: "high",
        affectedUrl: page.url,
        title: "Canonical URL is not absolute HTTPS",
        explanation: "Relative canonicals can cause inconsistent indexing across preview and production domains.",
        recommendedFix: `Set canonical explicitly to ${buildAbsoluteUrl(page.url)}.`,
        suggestedImplementation: "Ensure buildAbsoluteUrl() is used in route head() links.",
        status: "open",
        detectedAt: now,
      });
    }

    if (page.indexable && !page.includeInSitemap) {
      issues.push({
        id: `sitemap-miss-${page.url}`,
        issueCode: "INDEXABLE_MISSING_SITEMAP",
        severity: "medium",
        affectedUrl: page.url,
        title: "Indexable page excluded from XML sitemap",
        explanation: "Search engines discover important canonical pages faster when listed in sitemap.xml.",
        recommendedFix: "Enable sitemap inclusion for this canonical public URL.",
        suggestedImplementation: "Update sitemap inclusion in /admin/seo/sitemaps.",
        status: "open",
        detectedAt: now,
      });
    }

    if (!page.hasSchema) {
      issues.push({
        id: `schema-miss-${page.url}`,
        issueCode: "MISSING_SCHEMA",
        severity: "medium",
        affectedUrl: page.url,
        title: "Missing JSON-LD structured data",
        explanation: "Structured data improves entity clarity for search engines and AI answer engines.",
        recommendedFix: "Attach appropriate WebPage / Service / BlogPosting JSON-LD.",
        suggestedImplementation: "Render <JsonLd /> using src/lib/schema-engine.ts.",
        status: "open",
        detectedAt: now,
      });
    }

    const tKey = page.title.trim().toLowerCase();
    titleCounts.set(tKey, [...(titleCounts.get(tKey) || []), page.url]);
    const dKey = page.description.trim().toLowerCase();
    descCounts.set(dKey, [...(descCounts.get(dKey) || []), page.url]);
    const kKey = page.primaryKeyword?.trim().toLowerCase();
    if (kKey && kKey.length >= 4 && page.indexable) {
      keywordCounts.set(kKey, [...(keywordCounts.get(kKey) || []), page.url]);
    }
  }

  for (const [, urls] of titleCounts) {
    if (urls.length > 1) {
      issues.push({
        id: `dup-title-${urls[0]}`,
        issueCode: "DUPLICATE_TITLE",
        severity: "high",
        affectedUrl: urls.join(", "),
        title: "Duplicate page titles detected",
        explanation: "Multiple URLs share the same title tag, reducing topical differentiation.",
        recommendedFix: "Give each URL a unique, intent-specific title.",
        suggestedImplementation: "Differentiate titles in /admin/seo.",
        status: "open",
        detectedAt: now,
      });
    }
  }

  for (const [, urls] of descCounts) {
    if (urls.length > 1) {
      issues.push({
        id: `dup-desc-${urls[0]}`,
        issueCode: "DUPLICATE_DESCRIPTION",
        severity: "medium",
        affectedUrl: urls.join(", "),
        title: "Duplicate meta descriptions detected",
        explanation: "Duplicate descriptions reduce click-through differentiation in search results.",
        recommendedFix: "Write unique descriptions tailored to each page.",
        suggestedImplementation: "Edit meta_description in /admin/seo.",
        status: "open",
        detectedAt: now,
      });
    }
  }

  for (const [kw, urls] of keywordCounts) {
    if (urls.length > 1) {
      issues.push({
        id: `cannibal-${kw}`,
        issueCode: "KEYWORD_CANNIBALIZATION",
        severity: "medium",
        affectedUrl: urls.join(", "),
        title: `Overlapping primary keyword: "${kw}"`,
        explanation: "Two or more indexable pages target the exact same primary keyword, risking internal competition.",
        recommendedFix: "Differentiate each URL's target intent or consolidate overlapping pages.",
        suggestedImplementation: "Inspect Content Intelligence → Keyword Overlap Alerts.",
        status: "open",
        detectedAt: now,
      });
    }
  }

  if (options.pendingLocationCount > 0) {
    issues.push({
      id: "locations-pending",
      issueCode: "LOCATIONS_PENDING_VERIFICATION",
      severity: "medium",
      affectedUrl: "/locations",
      title: `${options.pendingLocationCount} location(s) awaiting verification`,
      explanation:
        "Pending locations are intentionally withheld from public branch listings and LocalBusiness schema to prevent misleading local SEO pages.",
      recommendedFix:
        "Verify real street address, hours, phone, and Google Business Profile before toggling status to Verified.",
      suggestedImplementation: "Open /admin/seo/locations to complete verification.",
      status: "open",
      detectedAt: now,
    });
    recommendations.push({
      recKey: "verify-locations",
      priority: "medium",
      category: "Local SEO",
      affectedUrl: "/locations",
      whatIsWrong: `${options.pendingLocationCount} Pakistan location records are still marked pending verification.`,
      whyItMatters: "Only verified operational locations should emit LocalBusiness schema or appear as official branches.",
      recommendedAction: "Confirm which addresses are active physical branches vs service areas, then verify real NAP details.",
      suggestedImplementation: "Admin → SEO & AI Search → Location Manager.",
      expectedBenefit: "Accurate local search eligibility without doorway-page or trust penalties.",
      status: "pending",
    });
  }

  if (!options.hasContactEmail || !options.hasContactPhone) {
    issues.push({
      id: "brand-nap-incomplete",
      issueCode: "BRAND_CONTACT_INCOMPLETE",
      severity: "medium",
      affectedUrl: "/contact",
      title: "Centralized Brand Settings missing verified contact fields",
      explanation:
        "Unprovided email/phone fields are kept empty intentionally instead of fabricating contact info.",
      recommendedFix: "Enter official business email, phone, and WhatsApp in Brand Settings.",
      suggestedImplementation: "Admin → SEO & AI Search → Brand Settings.",
      status: "open",
      detectedAt: now,
    });
  }

  if (!options.gscConnected) {
    recommendations.push({
      recKey: "connect-gsc",
      priority: "high",
      category: "Technical SEO",
      affectedUrl: "/admin/seo/integrations",
      whatIsWrong: "Google Search Console is not connected yet.",
      whyItMatters: "Without Search Console OAuth, clicks, impressions, CTR, and indexing metrics cannot be measured.",
      recommendedAction: "Configure GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET and connect your verified property.",
      suggestedImplementation: "Admin → SEO & AI Search → Integrations.",
      expectedBenefit: "Real search performance trends, low-CTR opportunity alerts, and verified sitemap status.",
      status: "pending",
    });
  }

  if (!options.bingConnected) {
    recommendations.push({
      recKey: "connect-bing",
      priority: "medium",
      category: "Technical SEO",
      affectedUrl: "/admin/seo/integrations",
      whatIsWrong: "Bing Webmaster Tools & IndexNow are not connected yet.",
      whyItMatters: "Bing feeds search results across Bing, Edge, DuckDuckGo, and Copilot answer experiences.",
      recommendedAction: "Add BING_WEBMASTER_API_KEY and INDEXNOW_KEY in server environment variables.",
      suggestedImplementation: "Admin → SEO & AI Search → Integrations.",
      expectedBenefit: "Faster content discovery on Bing and verifiable IndexNow submission history.",
      status: "pending",
    });
  }

  recommendations.push({
    recKey: "aeo-direct-answers",
    priority: "medium",
    category: "AEO",
    affectedUrl: "/blog",
    whatIsWrong: "Existing blog articles can strengthen question-based H2 summaries and concise 40–60 word answers.",
    whyItMatters: "Clear definitions, direct answers, and dated author attribution improve answer-engine extraction.",
    recommendedAction: "Add a TL;DR direct answer block and source citations at the top of each core guide.",
    suggestedImplementation: "Use the AEO & GEO Intelligence checklist in /admin/seo/ai-visibility.",
    expectedBenefit: "Stronger snippet readability and factual clarity for search and AI systems.",
    status: "pending",
  });

  if ((options.socialProfilesCount ?? 0) < 2) {
    recommendations.push({
      recKey: "geo-entity-consistency",
      priority: "low",
      category: "GEO",
      affectedUrl: "/about",
      whatIsWrong: "Organization entity has fewer than 2 external sameAs social profiles in Brand Settings.",
      whyItMatters: "Consistent cross-platform brand profiles reinforce entity disambiguation for AYMO.",
      recommendedAction: "Add official LinkedIn, Instagram, Facebook, and YouTube profile URLs in Brand Settings.",
      suggestedImplementation: "Admin → SEO & AI Search → Brand Settings.",
      expectedBenefit: "Clearer brand entity graph across search engines and AI knowledge panels.",
      status: "pending",
    });
  }

  // Deduct cleanly based on real detected severities
  let deduction = 0;
  for (const issue of issues) {
    if (issue.severity === "critical") deduction += 14;
    else if (issue.severity === "high") deduction += 7;
    else if (issue.severity === "medium") deduction += 3;
    else deduction += 1;
  }
  const healthScore = Math.max(0, Math.min(100, 100 - deduction));

  return { healthScore, issues, recommendations };
}

export function exportCsv(filename: string, rows: Record<string, string | number | boolean | null | undefined>[]) {
  if (typeof window === "undefined" || rows.length === 0) return;
  const headers = Object.keys(rows[0] || {});
  const escape = (val: unknown) => {
    const str = val === null || val === undefined ? "" : String(val);
    return `"${str.replace(/"/g, '""')}"`;
  };
  const csv = [
    headers.join(","),
    ...rows.map((r) => headers.map((h) => escape(r[h])).join(",")),
  ].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
