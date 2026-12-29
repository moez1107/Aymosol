import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  CheckCircle2,
  MessageCircle,
} from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import { buildDynamicWhatsAppUrl, useBrandSettings } from "@/lib/seo-store";
import { useSiteSettings } from "@/lib/site-settings";
import { getCaseStudyBySlug, portfolioProjects } from "@/lib/case-studies";

export const Route = createFileRoute("/work_/$slug")({
  beforeLoad: ({ params }) => {
    if (!getCaseStudyBySlug(params.slug)) {
      throw notFound();
    }
  },
  head: ({ params }) => {
    const study = getCaseStudyBySlug(params.slug);
    if (!study) {
      return { meta: [{ title: "Case Study Not Found | AYMO DIGITAL" }] };
    }
    const title = `${study.name} Case Study | ${study.categoryLabel} | AYMO DIGITAL`;
    const description = `${study.industry}: ${study.businessValue}`.slice(0, 160);
    const canonical = buildAbsoluteUrl(`/work/${study.id}`);
    const ogImage = buildAbsoluteUrl(study.image);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: canonical },
        { property: "og:image", content: ogImage },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: description },
        { name: "twitter:image", content: ogImage },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: CaseStudyDetailPage,
});

function CaseStudyDetailPage() {
  const { slug } = Route.useParams();
  const study = getCaseStudyBySlug(slug)!;
  const idx = portfolioProjects.findIndex((p) => p.id === study.id);
  const prevStudy = idx > 0 ? portfolioProjects[idx - 1] : portfolioProjects[portfolioProjects.length - 1];
  const nextStudy = idx < portfolioProjects.length - 1 ? portfolioProjects[idx + 1] : portfolioProjects[0];

  const { brand } = useBrandSettings();
  const { settings } = useSiteSettings();
  const waNumber = brand.whatsapp_number || settings.whatsapp_number;
  const waUrl = buildDynamicWhatsAppUrl(
    waNumber,
    `Hi AYMO Digital, I read the ${study.name} case study and want to discuss a similar project.`,
  );

  const canonical = buildAbsoluteUrl(`/work/${study.id}`);
  const schemas = [
    buildWebPageSchema({
      path: `/work/${study.id}`,
      title: `${study.name} Case Study | AYMO DIGITAL`,
      description: study.businessValue,
      type: "WebPage",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Work", path: "/work" },
      { name: study.name, path: `/work/${study.id}` },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: `${study.name} — ${study.categoryLabel} Case Study`,
      description: study.businessValue,
      image: [buildAbsoluteUrl(study.image)],
      dateModified: study.lastModified,
      author: {
        "@type": "Organization",
        name: "AYMO DIGITAL",
        url: "https://www.aymo.digital",
      },
      mainEntityOfPage: canonical,
    },
  ];

  return (
    <>
      <JsonLd data={schemas} />
      <SiteHeader />
      <main className="min-h-screen bg-background text-foreground">
        {/* Hero */}
        <section className="border-b border-border bg-card/60 pb-14 pt-28 sm:pt-32">
          <div className="page-shell">
            <Link
              to="/work"
              className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-muted-foreground transition hover:text-espresso"
            >
              <ArrowLeft className="size-3.5" /> Back to All Case Studies
            </Link>

            <div className="mt-6 grid items-center gap-10 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary">
                  <span>{study.categoryLabel}</span>
                  <span className="opacity-40">·</span>
                  <span className="text-muted-foreground">{study.industry}</span>
                </div>
                <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight text-espresso sm:text-5xl">
                  {study.name}
                </h1>
                <p className="mt-4 text-base leading-7 text-muted-foreground">
                  {study.businessValue}
                </p>

                <div className="mt-6 grid grid-cols-3 gap-3">
                  {study.metrics.map((m) => (
                    <div key={m.label} className="rounded-2xl border border-border bg-background p-3.5">
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                        {m.label}
                      </div>
                      <div className="mt-1 font-display text-sm font-extrabold text-espresso sm:text-base">
                        {m.value}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-7 flex flex-wrap gap-3">
                  <Link
                    to="/contact"
                    search={{ mode: "booking" }}
                    className="inline-flex h-11 items-center gap-2 rounded-full bg-espresso px-6 text-xs font-bold text-white transition hover:bg-cocoa"
                  >
                    Build Something Similar <ArrowRight className="size-4" />
                  </Link>
                  {waUrl && (
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-11 items-center gap-2 rounded-full border border-border bg-background px-5 text-xs font-bold text-foreground transition hover:border-emerald-500/40 hover:text-emerald-700"
                    >
                      <MessageCircle className="size-4" /> Ask on WhatsApp
                    </a>
                  )}
                </div>
              </div>

              <div className="lg:col-span-6">
                <div className="relative overflow-hidden rounded-3xl border border-border bg-muted shadow-lg">
                  <img
                    src={study.image}
                    alt={study.imageAlt}
                    width={1200}
                    height={800}
                    className="aspect-[3/2] w-full object-cover"
                  />
                  <span className="absolute bottom-4 right-4 rounded-full bg-emerald-600/95 px-3.5 py-1 text-xs font-bold text-white shadow">
                    ✓ {study.liveStatus}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Challenge → Solution → Deliverables */}
        <section className="page-shell py-16">
          <div className="grid gap-8 lg:grid-cols-12">
            <div className="space-y-8 lg:col-span-8">
              <article className="rounded-3xl border border-border bg-card p-7 sm:p-9">
                <span className="text-xs font-extrabold uppercase tracking-widest text-primary">
                  01 · The Challenge
                </span>
                <h2 className="mt-2 font-display text-2xl font-bold text-espresso">
                  What was holding growth back
                </h2>
                <p className="mt-3 text-sm leading-7 text-muted-foreground sm:text-base">
                  {study.challenge}
                </p>
              </article>

              <article className="rounded-3xl border border-border bg-card p-7 sm:p-9">
                <span className="text-xs font-extrabold uppercase tracking-widest text-primary">
                  02 · The Solution
                </span>
                <h2 className="mt-2 font-display text-2xl font-bold text-espresso">
                  What AYMO DIGITAL engineered &amp; launched
                </h2>
                <p className="mt-3 text-sm leading-7 text-muted-foreground sm:text-base">
                  {study.whatWeBuilt}
                </p>

                <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                  {study.capabilities.map((cap) => (
                    <li
                      key={cap}
                      className="flex items-start gap-2.5 rounded-xl border border-border bg-background p-3.5 text-sm text-foreground"
                    >
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>
              </article>

              <article className="rounded-3xl border border-espresso/15 bg-espresso p-7 text-white sm:p-9">
                <span className="text-xs font-extrabold uppercase tracking-widest text-white/70">
                  03 · Commercial Outcome
                </span>
                <h2 className="mt-2 font-display text-2xl font-bold">
                  Measurable business value delivered
                </h2>
                <p className="mt-3 text-sm leading-7 text-white/85 sm:text-base">
                  {study.businessValue}
                </p>
              </article>
            </div>

            <aside className="space-y-6 lg:col-span-4">
              <div className="rounded-3xl border border-border bg-card p-6">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                  Technology Stack
                </h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {study.techStack.map((tech) => (
                    <span
                      key={tech}
                      className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground"
                    >
                      {tech}
                    </span>
                  ))}
                </div>
              </div>

              <div className="rounded-3xl border border-border bg-card p-6">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-primary">
                  <Calculator className="size-4" /> Free Growth Forecast
                </div>
                <h3 className="mt-2 font-display text-lg font-bold text-espresso">
                  Model your own ROI
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  Use our interactive ROI Calculator to estimate leads, revenue, and ROAS for your industry and monthly budget.
                </p>
                <Link
                  to="/roi-calculator"
                  className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-espresso px-4 text-xs font-bold text-white transition hover:bg-cocoa"
                >
                  Open ROI Calculator <ArrowRight className="size-3.5" />
                </Link>
              </div>
            </aside>
          </div>

          {/* Prev / Next navigation */}
          <div className="mt-14 grid gap-4 border-t border-border pt-10 sm:grid-cols-2">
            {prevStudy && (
              <Link
                to="/work/$slug"
                params={{ slug: prevStudy.id }}
                className="group rounded-2xl border border-border bg-card p-5 transition hover:border-espresso/30"
              >
                <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  <ArrowLeft className="size-3.5" /> Previous Case Study
                </span>
                <p className="mt-1 font-display text-lg font-bold text-espresso group-hover:text-primary">
                  {prevStudy.name}
                </p>
              </Link>
            )}
            {nextStudy && (
              <Link
                to="/work/$slug"
                params={{ slug: nextStudy.id }}
                className="group rounded-2xl border border-border bg-card p-5 text-left transition hover:border-espresso/30 sm:text-right"
              >
                <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
                  Next Case Study <ArrowRight className="size-3.5" />
                </span>
                <p className="mt-1 font-display text-lg font-bold text-espresso group-hover:text-primary">
                  {nextStudy.name}
                </p>
              </Link>
            )}
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
