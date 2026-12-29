import { Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, ChevronDown, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { PageHero, SiteFooter, SiteHeader } from "@/components/site";
import { WhatsAppIcon } from "@/components/site/FloatingWhatsApp";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  BeforeAfterProofSection,
  ClientVideoTestimonialsSection,
  FounderIntroVideoSection,
  VerifiedProfilesStrip,
} from "@/components/proof/ProofMediaSections";
import { CITY_SEO_PAGE_LIST, type CitySeoPageData } from "@/lib/city-seo-pages";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildFaqSchema, buildServiceSchema } from "@/lib/schema-engine";
import { buildDynamicWhatsAppUrl, useBrandSettings } from "@/lib/seo-store";
import { useSiteSettings } from "@/lib/site-settings";

export function buildCitySeoHead(page: CitySeoPageData) {
  const canonical = buildAbsoluteUrl(`/${page.slug}`);
  return {
    meta: [
      { title: page.title },
      { name: "description", content: page.description },
      { property: "og:title", content: page.title },
      { property: "og:description", content: page.description },
      { property: "og:type", content: "website" },
      { property: "og:url", content: canonical },
      { property: "og:image", content: buildAbsoluteUrl("/aymo-logo.png") },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: canonical }],
  };
}

export function CityServiceLanding({ page }: { page: CitySeoPageData }) {
  const { brand } = useBrandSettings();
  const { settings } = useSiteSettings();
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const waNumber = brand.whatsapp_number?.trim() || settings.whatsapp_number?.trim() || "";
  const waUrl = waNumber
    ? buildDynamicWhatsAppUrl(
        waNumber,
        `Hi AYMO Digital, I found your *${page.title.replace(" | AYMO", "")}* page and would like to discuss my project.`,
      )
    : "";

  const siblings = CITY_SEO_PAGE_LIST.filter((p) => p.slug !== page.slug);

  const schemas = [
    buildServiceSchema({
      name: page.title.replace(" | AYMO", ""),
      description: page.description,
      path: `/${page.slug}`,
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Services", path: "/services" },
      { name: page.title.replace(" | AYMO", ""), path: `/${page.slug}` },
    ]),
    buildFaqSchema(page.faqs.map((f) => ({ question: f.q, answer: f.a }))),
  ];

  return (
    <main className="overflow-x-clip bg-background text-foreground">
      <JsonLd data={schemas} />
      <SiteHeader />

      <PageHero
        eyebrow={page.eyebrow}
        title={page.h1}
        highlight={page.h1Highlight}
        text={page.lead}
      />

      {/* Primary Action Strip */}
      <section className="page-shell -mt-8 pb-8">
        <div className="mx-auto flex max-w-4xl flex-col items-center gap-5 rounded-3xl border border-espresso/12 bg-white/90 p-6 shadow-soft backdrop-blur-md sm:p-7">
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs font-semibold text-espresso/85">
            {page.highlights.map((item) => (
              <span key={item} className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="size-3.5 text-emerald-600" />
                {item}
              </span>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/offer"
              search={{ track: page.offerTrack }}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-espresso px-6 text-sm font-bold text-white shadow-sm transition hover:bg-cocoa"
            >
              Get Free Growth Plan <ArrowRight className="size-4" />
            </Link>
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center gap-2 rounded-full bg-[#25D366] px-6 text-sm font-bold text-white shadow-sm transition hover:bg-[#1fb858]"
              >
                <WhatsAppIcon className="size-4" /> WhatsApp Now
              </a>
            )}
            <Link
              to="/pricing"
              className="inline-flex h-11 items-center rounded-full border border-espresso/20 bg-white px-5 text-sm font-bold text-espresso transition hover:border-primary/40 hover:text-primary"
            >
              View Pricing
            </Link>
          </div>
        </div>
      </section>

      <VerifiedProfilesStrip />

      {/* Deliverables */}
      <section className="page-shell py-14">
        <div className="mx-auto max-w-2xl text-center">
          <p className="eyebrow">{page.marketLabel}</p>
          <h2 className="section-title">
            What we deliver <span>end-to-end.</span>
          </h2>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {page.deliverables.map((d) => (
            <article
              key={d.title}
              className="rounded-2xl border border-espresso/12 bg-white p-6 shadow-xs"
            >
              <h3 className="font-display text-lg font-bold text-espresso">{d.title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{d.detail}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Real Admin-uploaded Founder Video, Before/After Proof & Client Videos */}
      <FounderIntroVideoSection />
      <BeforeAfterProofSection />
      <ClientVideoTestimonialsSection />

      {/* Process */}
      <section className="border-y border-border bg-muted/35 py-16">
        <div className="page-shell">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow">Clear Execution Plan</p>
            <h2 className="section-title">
              How we work <span>step by step.</span>
            </h2>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {page.process.map((p) => (
              <div key={p.step} className="rounded-2xl border border-espresso/10 bg-white p-6 shadow-xs">
                <span className="font-display text-3xl font-extrabold text-primary/35">{p.step}</span>
                <h3 className="mt-2 font-display text-lg font-bold text-espresso">{p.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{p.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="page-shell py-16">
        <div className="mx-auto max-w-3xl">
          <div className="text-center">
            <p className="eyebrow">Common Questions</p>
            <h2 className="section-title">
              FAQs about <span>{page.h1Highlight}.</span>
            </h2>
          </div>
          <div className="mt-8 space-y-3">
            {page.faqs.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={faq.q}
                  className="overflow-hidden rounded-2xl border border-espresso/12 bg-white"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-bold text-espresso"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`size-4 shrink-0 text-primary transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-espresso/10 px-5 py-4 text-sm leading-6 text-muted-foreground">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Cross-links to other city/service SEO pages */}
      <section className="page-shell pb-16">
        <div className="rounded-3xl border border-espresso/12 bg-sand/35 p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-primary">
                <ShieldCheck className="size-3.5" /> Explore Specialized Services
              </p>
              <h2 className="mt-1 font-display text-xl font-bold text-espresso">
                More Islamabad &amp; Pakistan Growth Pages
              </h2>
            </div>
            <Link
              to="/services/$service"
              params={{ service: page.serviceSlug }}
              className="text-xs font-bold text-primary hover:underline"
            >
              View full service details →
            </Link>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {siblings.map((s) => (
              <Link
                key={s.slug}
                to={`/${s.slug}`}
                className="rounded-xl border border-espresso/10 bg-white p-4 text-xs font-bold text-espresso transition hover:border-primary hover:text-primary"
              >
                {s.title.replace(" | AYMO", "")}
              </Link>
            ))}
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
