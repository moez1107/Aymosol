import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  Filter,
  MessageCircle,
  X,
  ZoomIn,
} from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { PageHero, Reveal, SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import { buildDynamicWhatsAppUrl, useBrandSettings } from "@/lib/seo-store";
import { useSiteSettings } from "@/lib/site-settings";
import { portfolioProjects, type CaseStudy } from "@/lib/case-studies";

export { portfolioProjects, type CaseStudy };

export const Route = createFileRoute("/work")({
  validateSearch: (search: Record<string, unknown>): { category?: string } => {
    const allowed = new Set(["all", "ecommerce", "software", "realestate"]);
    const raw = typeof search["category"] === "string" ? search["category"] : undefined;
    return raw && allowed.has(raw) ? { category: raw } : {};
  },
  head: () => {
    const title = "Our Work & Case Studies | AYMO";
    const description =
      "Explore completed digital engineering, e-commerce, custom CRM, and customer acquisition projects delivered by AYMO.";
    const canonical = buildAbsoluteUrl("/work");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        { property: "og:image", content: buildAbsoluteUrl("/creatives-2.webp") },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: WorkPage,
});

// Case study data is exported from src/lib/case-studies.ts for shared SEO & sitemap use.

// ─── Real Portfolio Gallery Images ───────────────────────────────────────────
type GalleryCategory = "web" | "marketing" | "graphics";

type GalleryItem = {
  src: string;
  alt: string;
  category: GalleryCategory;
  label: string;
};

const galleryItems: GalleryItem[] = [
  // Web Design Portfolio
  { src: "/portfolio/web/1.webp",  alt: "Website design project 1 by AYMO DIGITAL",  category: "web", label: "Web Design" },
  { src: "/portfolio/web/2.webp",  alt: "Website design project 2 by AYMO DIGITAL",  category: "web", label: "Web Design" },
  { src: "/portfolio/web/3.webp",  alt: "Website design project 3 by AYMO DIGITAL",  category: "web", label: "Web Design" },
  { src: "/portfolio/web/4.webp",  alt: "Website design project 4 by AYMO DIGITAL",  category: "web", label: "Web Design" },
  { src: "/portfolio/web/5.webp",  alt: "Website design project 5 by AYMO DIGITAL",  category: "web", label: "Web Design" },
  { src: "/portfolio/web/6.webp",  alt: "Website design project 6 by AYMO DIGITAL",  category: "web", label: "Web Design" },
  { src: "/portfolio/web/7.webp",  alt: "Website design project 7 by AYMO DIGITAL",  category: "web", label: "Web Design" },
  { src: "/portfolio/web/8.webp",  alt: "Website design project 8 by AYMO DIGITAL",  category: "web", label: "Web Design" },
  { src: "/portfolio/web/9.webp",  alt: "Website design project 9 by AYMO DIGITAL",  category: "web", label: "Web Design" },
  // Marketing Creatives
  { src: "/portfolio/marketing/1.webp",  alt: "Marketing campaign creative 1 by AYMO DIGITAL",  category: "marketing", label: "Marketing" },
  { src: "/portfolio/marketing/2.webp",  alt: "Marketing campaign creative 2 by AYMO DIGITAL",  category: "marketing", label: "Marketing" },
  { src: "/portfolio/marketing/3.webp",  alt: "Marketing campaign creative 3 by AYMO DIGITAL",  category: "marketing", label: "Marketing" },
  { src: "/portfolio/marketing/4.webp",  alt: "Marketing campaign creative 4 by AYMO DIGITAL",  category: "marketing", label: "Marketing" },
  { src: "/portfolio/marketing/5.webp",  alt: "Marketing campaign creative 5 by AYMO DIGITAL",  category: "marketing", label: "Marketing" },
  { src: "/portfolio/marketing/6.webp",  alt: "Marketing campaign creative 6 by AYMO DIGITAL",  category: "marketing", label: "Marketing" },
  { src: "/portfolio/marketing/7.webp",  alt: "Marketing campaign creative 7 by AYMO DIGITAL",  category: "marketing", label: "Marketing" },
  { src: "/portfolio/marketing/8.webp",  alt: "Marketing campaign creative 8 by AYMO DIGITAL",  category: "marketing", label: "Marketing" },
  { src: "/portfolio/marketing/9.webp",  alt: "Marketing campaign creative 9 by AYMO DIGITAL",  category: "marketing", label: "Marketing" },
  { src: "/portfolio/marketing/10.webp", alt: "Marketing campaign creative 10 by AYMO DIGITAL", category: "marketing", label: "Marketing" },
  { src: "/portfolio/marketing/11.webp", alt: "Marketing campaign creative 11 by AYMO DIGITAL", category: "marketing", label: "Marketing" },
  { src: "/portfolio/marketing/12.webp", alt: "Marketing campaign creative 12 by AYMO DIGITAL", category: "marketing", label: "Marketing" },
  { src: "/portfolio/marketing/13.webp", alt: "Marketing campaign creative 13 by AYMO DIGITAL", category: "marketing", label: "Marketing" },
  { src: "/portfolio/marketing/14.webp", alt: "Marketing campaign creative 14 by AYMO DIGITAL", category: "marketing", label: "Marketing" },
  { src: "/portfolio/marketing/15.webp", alt: "Marketing campaign creative 15 by AYMO DIGITAL", category: "marketing", label: "Marketing" },
  { src: "/portfolio/marketing/16.webp", alt: "Marketing campaign creative 16 by AYMO DIGITAL", category: "marketing", label: "Marketing" },
  { src: "/portfolio/marketing/17.webp", alt: "Marketing campaign creative 17 by AYMO DIGITAL", category: "marketing", label: "Marketing" },
  // Graphics & Branding
  { src: "/portfolio/graphics/branding-1.webp",    alt: "Brand identity design 1 by AYMO DIGITAL",   category: "graphics", label: "Branding" },
  { src: "/portfolio/graphics/branding-2.webp",    alt: "Brand identity design 2 by AYMO DIGITAL",   category: "graphics", label: "Branding" },
  { src: "/portfolio/graphics/branding-3.webp",    alt: "Brand identity design 3 by AYMO DIGITAL",   category: "graphics", label: "Branding" },
  { src: "/portfolio/graphics/creatives-1.webp",   alt: "Creative design 1 by AYMO DIGITAL",         category: "graphics", label: "Creatives" },
  { src: "/portfolio/graphics/creatives-2.webp",   alt: "Creative design 2 by AYMO DIGITAL",         category: "graphics", label: "Creatives" },
  { src: "/portfolio/graphics/c-post-1.webp",      alt: "Social media post design 1 by AYMO DIGITAL", category: "graphics", label: "Social Posts" },
  { src: "/portfolio/graphics/c-post-2.webp",      alt: "Social media post design 2 by AYMO DIGITAL", category: "graphics", label: "Social Posts" },
  { src: "/portfolio/graphics/logofolio-1.webp",   alt: "Logo design portfolio by AYMO DIGITAL",     category: "graphics", label: "Logofolio" },
  { src: "/portfolio/graphics/presentation-1.webp", alt: "Presentation design 1 by AYMO DIGITAL",   category: "graphics", label: "Presentations" },
  { src: "/portfolio/graphics/presentation-2.webp", alt: "Presentation design 2 by AYMO DIGITAL",   category: "graphics", label: "Presentations" },
  { src: "/portfolio/graphics/presentation-3.webp", alt: "Presentation design 3 by AYMO DIGITAL",   category: "graphics", label: "Presentations" },
  { src: "/portfolio/graphics/graphics-1st-page.webp", alt: "AYMO DIGITAL graphics portfolio cover", category: "graphics", label: "Graphics" },
];

// ─── Lightbox Component ───────────────────────────────────────────────────────
function Lightbox({ item, onClose, onPrev, onNext }: {
  item: GalleryItem;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 backdrop-blur-sm"
      onClick={onClose}
    >
      <button
        onClick={onClose}
        className="absolute right-4 top-4 z-10 flex size-10 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
        aria-label="Close"
      >
        <X className="size-5" />
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); onPrev(); }}
        className="absolute left-4 top-1/2 -translate-y-1/2 z-10 flex size-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors text-xl font-bold"
        aria-label="Previous"
      >
        ‹
      </button>
      <button
        onClick={(e) => { e.stopPropagation(); onNext(); }}
        className="absolute right-4 top-1/2 -translate-y-1/2 z-10 flex size-11 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors text-xl font-bold"
        aria-label="Next"
      >
        ›
      </button>
      <div
        className="relative max-h-[90vh] max-w-[90vw] overflow-hidden rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <img
          src={item.src}
          alt={item.alt}
          width={1200}
          height={900}
          decoding="async"
          className="max-h-[88vh] max-w-[88vw] object-contain shadow-2xl"
        />
        <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/70 to-transparent px-6 py-4">
          <span className="rounded-full bg-primary/90 px-3 py-1 text-xs font-bold text-white">
            {item.label}
          </span>
        </div>
      </div>
    </div>
  );
}

// ─── Portfolio Gallery Section ────────────────────────────────────────────────
function PortfolioGallery() {
  const [galleryFilter, setGalleryFilter] = useState<"all" | GalleryCategory>("all");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const filtered = galleryFilter === "all"
    ? galleryItems
    : galleryItems.filter((g) => g.category === galleryFilter);

  const openLightbox = (indexInFiltered: number) => setLightboxIndex(indexInFiltered);
  const closeLightbox = () => setLightboxIndex(null);
  const prevImage = () => setLightboxIndex((i) => (i === null ? 0 : (i - 1 + filtered.length) % filtered.length));
  const nextImage = () => setLightboxIndex((i) => (i === null ? 0 : (i + 1) % filtered.length));

  return (
    <section className="page-shell py-20">
      {/* Section Header */}
      <Reveal className="mx-auto mb-10 max-w-2xl text-center">
        <p className="eyebrow">Creative Portfolio</p>
        <h2 className="section-title">
          Real Work. <span>Real Results.</span>
        </h2>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          A selection of website designs, marketing creatives, branding systems, and graphic design work delivered for our clients.
        </p>
      </Reveal>

      {/* Filter Tabs */}
      <div className="mb-8 flex flex-wrap items-center justify-center gap-2">
        {([
          { key: "all",       label: `All (${galleryItems.length})` },
          { key: "web",       label: `Web Design (${galleryItems.filter(g => g.category === "web").length})` },
          { key: "marketing", label: `Marketing (${galleryItems.filter(g => g.category === "marketing").length})` },
          { key: "graphics",  label: `Graphics & Branding (${galleryItems.filter(g => g.category === "graphics").length})` },
        ] as const).map(({ key, label }) => (
          <Button
            key={key}
            type="button"
            size="sm"
            variant={galleryFilter === key ? "default" : "outline"}
            onClick={() => setGalleryFilter(key)}
          >
            {label}
          </Button>
        ))}
      </div>

      {/* Gallery Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-4">
        {filtered.map((item, idx) => (
          <Reveal key={item.src} delay={(idx % 4) * 60}>
            <button
              type="button"
              className="group relative aspect-square w-full overflow-hidden rounded-xl border border-border bg-muted shadow-soft transition-all duration-300 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg focus-visible:outline-primary"
              onClick={() => openLightbox(idx)}
              aria-label={`View ${item.alt}`}
            >
              <img
                src={item.src}
                alt={item.alt}
                width={600}
                height={600}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              {/* Overlay */}
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/0 opacity-0 transition-all duration-300 group-hover:bg-black/55 group-hover:opacity-100">
                <ZoomIn className="size-7 text-white drop-shadow-lg" />
                <span className="rounded-full bg-primary/90 px-3 py-1 text-[11px] font-bold text-white">
                  {item.label}
                </span>
              </div>
            </button>
          </Reveal>
        ))}
      </div>

      {/* Lightbox */}
      {lightboxIndex !== null && filtered[lightboxIndex] && (
        <Lightbox
          item={filtered[lightboxIndex]}
          onClose={closeLightbox}
          onPrev={prevImage}
          onNext={nextImage}
        />
      )}
    </section>
  );
}


function WorkPage() {
  const { category } = Route.useSearch();
  const [filter, setFilter] = useState<string>(category || "all");

  useEffect(() => {
    setFilter(category || "all");
  }, [category]);

  const filtered = filter === "all"
    ? portfolioProjects
    : portfolioProjects.filter((p) => p.category === filter);

  const schemas = [
    buildWebPageSchema({
      path: "/work",
      title: "Our Work & Case Studies | AYMO",
      description:
        "Completed digital engineering, e-commerce, custom CRM, and customer acquisition projects delivered by AYMO.",
      type: "CollectionPage",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Work", path: "/work" },
    ]),
  ];

  return (
    <main className="overflow-x-clip bg-transparent text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />

      <PageHero
        eyebrow="Our Work & Capabilities"
        title="Real Business Challenges."
        highlight="Practical Deliverables."
        text="Every system we design, build, or market starts with a commercial objective. Here is how we help businesses streamline operations, launch high-conversion platforms, and acquire paying customers."
      />

      {/* ── Filter Bar ── */}
      <section className="border-b border-border bg-card py-6">
        <div className="page-shell flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground mr-2">
              <Filter className="size-3.5" /> Category:
            </span>
            <Button
              type="button"
              size="sm"
              variant={filter === "all" ? "default" : "outline"}
              onClick={() => setFilter("all")}
            >
              All Projects ({portfolioProjects.length})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={filter === "ecommerce" ? "default" : "outline"}
              onClick={() => setFilter("ecommerce")}
            >
              E-Commerce ({portfolioProjects.filter((p) => p.category === "ecommerce").length})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={filter === "software" ? "default" : "outline"}
              onClick={() => setFilter("software")}
            >
              Business Software &amp; CRM ({portfolioProjects.filter((p) => p.category === "software").length})
            </Button>
            <Button
              type="button"
              size="sm"
              variant={filter === "realestate" ? "default" : "outline"}
              onClick={() => setFilter("realestate")}
            >
              Real Estate &amp; Funnels ({portfolioProjects.filter((p) => p.category === "realestate").length})
            </Button>
          </div>

          <p className="text-xs text-muted-foreground">
            Showing <strong className="text-foreground">{filtered.length}</strong> verified project case studies
          </p>
        </div>
      </section>

      {/* ── Case Studies Grid ── */}
      <section className="page-shell space-y-16 py-16">
        {filtered.map((study, index) => (
          <Reveal key={study.id}>
            <article className={`grid gap-8 overflow-hidden rounded-2xl border border-border bg-card shadow-soft lg:grid-cols-[1.1fr_1fr] ${index % 2 === 1 ? "lg:[direction:rtl]" : ""}`}>
              {/* Image & Status */}
              <div className="relative min-h-[300px] overflow-hidden bg-muted [direction:ltr] lg:min-h-[440px]">
                <img
                  src={study.image}
                  alt={study.imageAlt}
                  loading="lazy"
                  width={1200}
                  height={800}
                  className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between">
                  <span className="rounded-full bg-background/90 px-3 py-1 text-xs font-bold text-primary backdrop-blur-md">
                    {study.industry}
                  </span>
                  <span className="rounded-full bg-emerald-500/90 px-3 py-1 text-[11px] font-bold text-white backdrop-blur-md">
                    ✓ {study.liveStatus}
                  </span>
                </div>
              </div>

              {/* Content */}
              <div className="flex flex-col p-8 [direction:ltr] sm:p-10">
                <span className="text-[11px] font-bold uppercase tracking-wider text-primary">
                  {study.categoryLabel} Case Study
                </span>
                <h2 className="mt-2 font-display text-2xl font-extrabold sm:text-3xl">
                  {study.name}
                </h2>

                <div className="mt-5 space-y-4 text-sm leading-6">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      The Business Challenge:
                    </h3>
                    <p className="mt-1 text-muted-foreground">{study.challenge}</p>
                  </div>

                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                      What AYMO DIGITAL Delivered:
                    </h3>
                    <p className="mt-1 font-medium text-foreground">{study.whatWeBuilt}</p>
                  </div>
                </div>

                <div className="mt-6 border-t border-border/60 pt-4">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-foreground/80">
                    Key Capabilities Delivered:
                  </h3>
                  <ul className="mt-2.5 grid gap-2 sm:grid-cols-2">
                    {study.capabilities.map((cap) => (
                      <li key={cap} className="flex items-start gap-2 text-xs text-muted-foreground">
                        <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-primary" />
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 rounded-lg border border-primary/20 bg-primary/5 p-4">
                  <p className="text-xs font-bold uppercase tracking-wider text-primary">Commercial Value Created</p>
                  <p className="mt-1 text-xs leading-5 text-foreground">{study.businessValue}</p>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-1.5 border-t border-border/60 pt-4">
                  <span className="text-[11px] font-bold text-muted-foreground mr-1">Stack:</span>
                  {study.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded bg-muted px-2 py-0.5 text-[10px] font-semibold text-muted-foreground"
                    >
                      {tech}
                    </span>
                  ))}
                </div>

                <div className="mt-8 flex flex-wrap gap-3">
                  <Button asChild variant="hero">
                    <Link to="/work/$slug" params={{ slug: study.id }}>
                      Read Full Case Study <ArrowRight className="size-4" />
                    </Link>
                  </Button>
                  <DynamicWorkWaButton
                    label="Inquire on WhatsApp"
                    message={`Hi Moez, I saw the ${study.name} case study and want to discuss a similar project.`}
                    variant="outline"
                  />
                </div>
              </div>
            </article>
          </Reveal>
        ))}
      </section>

      {/* ── Real Creative Portfolio Gallery ── */}
      <PortfolioGallery />

      {/* ── Client Partnership Standards ── */}
      <section className="border-y border-border bg-muted/40 py-20">
        <div className="page-shell">
          <Reveal className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Our Delivery Standards</p>
            <h2 className="section-title">
              What it feels like to <span>partner with AYMO DIGITAL.</span>
            </h2>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              We hold ourselves to strict operational standards on every engagement.
            </p>
          </Reveal>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "Weekly Sprint Visibility",
                body: "You receive a clear breakdown of delivered code, active ad sets, and next week's sprint goals every Monday. No mystery and no radio silence.",
              },
              {
                title: "Complete Code & Account Ownership",
                body: "All GitHub repositories, domain records, ad accounts, and databases are created in your company's name. You always own 100% of your assets.",
              },
              {
                title: "Direct Founder Access",
                body: "Moez Rehman and Malaika Jahangir remain your primary strategic contacts from discovery to deployment and post-launch optimization.",
              },
            ].map((std, i) => (
              <Reveal key={std.title} delay={i * 100}>
                <div className="h-full rounded-xl border border-border bg-card p-7 shadow-soft">
                  <span className="font-display text-sm font-extrabold text-primary">0{i + 1}</span>
                  <h3 className="mt-3 font-display text-lg font-extrabold">{std.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{std.body}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ── Consultation CTA ── */}
      <section className="bg-results text-results-foreground">
        <Reveal className="page-shell flex flex-col items-center gap-6 py-20 text-center">
          <h2 className="max-w-xl font-display text-3xl font-extrabold sm:text-4xl">
            Have a project in mind for <span className="text-highlight">your business?</span>
          </h2>
          <p className="max-w-md text-sm leading-6 text-results-muted">
            Share your goals and requirements. We'll provide a frank assessment of viability, scope, timelines, and costs.
          </p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button asChild variant="results" size="lg">
              <Link to="/contact">
                Talk About Your Project <ArrowRight className="size-4" />
              </Link>
            </Button>
            <DynamicWorkWaButton
              label="WhatsApp Us Directly"
              message="Hi Aymo Digital, I have a new project I'd like to discuss."
              variant="outline"
              size="lg"
            />
          </div>
        </Reveal>
      </section>

      <SiteFooter />
    </main>
  );
}

function DynamicWorkWaButton({
  label,
  message,
  variant,
  size,
}: {
  label: string;
  message: string;
  variant: "outline" | "hero";
  size?: "lg" | "default";
}) {
  const { brand } = useBrandSettings();
  const { settings } = useSiteSettings();
  const waUrl = buildDynamicWhatsAppUrl(brand.whatsapp_number || settings.whatsapp_number, message);
  if (!waUrl) return null;
  return (
    <Button asChild variant={variant} size={size}>
      <a href={waUrl} target="_blank" rel="noopener noreferrer">
        {label} <MessageCircle className="size-4" />
      </a>
    </Button>
  );
}
