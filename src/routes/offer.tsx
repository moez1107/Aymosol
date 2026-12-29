import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Lock,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { toast } from "sonner";
import { WhatsAppIcon } from "@/components/site/FloatingWhatsApp";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  BeforeAfterProofSection,
  ClientVideoTestimonialsSection,
  FounderIntroVideoSection,
  VerifiedProfilesStrip,
} from "@/components/proof/ProofMediaSections";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import { buildDynamicWhatsAppUrl, buildTelHref, useBrandSettings } from "@/lib/seo-store";
import { useSiteSettings } from "@/lib/site-settings";
import { supabase } from "@/integrations/supabase/legacy-client";
import { appendAttributionNote } from "@/lib/attribution";
import { ANALYTICS_EVENTS } from "@/lib/analytics-config";
import { track } from "@/lib/track";
import { trackMetaLead } from "@/lib/meta-pixel/events";

type OfferTrackKey = "web" | "seo" | "ads";

const OFFER_TRACKS: Record<
  OfferTrackKey,
  {
    label: string;
    eyebrow: string;
    headline: string;
    highlight: string;
    subhead: string;
    serviceName: string;
    painPoints: string[];
    deliverables: string[];
    timeline: string;
    startingPkr: string;
    startingGbp: string;
  }
> = {
  web: {
    label: "Website / Shopify",
    eyebrow: "High-Converting Websites & Stores",
    headline: "Get a Fast Website That Actually Brings",
    highlight: "Daily Enquiries",
    subhead:
      "Stop losing paid clicks to slow, outdated pages. We build mobile-first websites, Shopify stores, and custom admin panels with Meta CAPI tracking and 100% code ownership.",
    serviceName: "Website / Shopify Build",
    painPoints: [
      "Slow mobile load times burning your Meta Ads budget",
      "Visitors leave without calling or messaging on WhatsApp",
      "No admin panel — you depend on a developer for tiny edits",
    ],
    deliverables: [
      "Mobile-first custom design & development",
      "Direct WhatsApp + lead form routing to your CRM/Admin",
      "Meta Pixel + GA4 + SEO titles & schema configured",
      "Full domain, hosting & GitHub ownership from day one",
    ],
    timeline: "2–4 weeks typical launch",
    startingPkr: "PKR 85,000+",
    startingGbp: "GBP 750+",
  },
  seo: {
    label: "SEO & Google",
    eyebrow: "Technical & Local SEO Growth",
    headline: "Turn Google Searches Into Consistent",
    highlight: "Free Client Leads",
    subhead:
      "We fix canonical/indexing issues, Core Web Vitals, city landing pages, schema markup, and Google Business Profile signals so ready-to-buy customers find you first.",
    serviceName: "SEO & Google Ranking",
    painPoints: [
      "Site is indexed but stuck at 0 organic clicks in Search Console",
      "Canonical/sitemap mismatches splitting your Google rankings",
      "Competitors with weaker services outrank you in Islamabad",
    ],
    deliverables: [
      "Complete technical SEO, canonical & sitemap cleanup",
      "Geo-targeted titles, <=155 char meta descriptions & H1s",
      "City/service landing pages + schema markup",
      "Monthly Search Console progress & backlink roadmap",
    ],
    timeline: "First technical wins in 14–21 days",
    startingPkr: "PKR 45,000 / mo",
    startingGbp: "GBP 450 / mo",
  },
  ads: {
    label: "Meta & Google Ads",
    eyebrow: "Paid Acquisition & Lead Funnels",
    headline: "Scale Meta & Google Ads With Real",
    highlight: "Tracked Enquiries",
    subhead:
      "End-to-end ad creatives, server-side CAPI tracking, distraction-free landing pages, and weekly ROI optimization focused on booked calls and WhatsApp leads.",
    serviceName: "Meta & Google Ads Management",
    painPoints: [
      "Boosting posts with no pixel tracking or real lead funnel",
      "High ad spend with unqualified messages and low close rate",
      "Zero clarity on which campaign brought actual customers",
    ],
    deliverables: [
      "Campaign strategy, ad copy & creative direction",
      "Deduplicated Meta Pixel + CAPI + WhatsApp click tracking",
      "Dedicated mobile-first offer landing page setup",
      "Weekly cost-per-lead & revenue optimization report",
    ],
    timeline: "Launch in 5–7 business days",
    startingPkr: "PKR 55,000 / mo + ad spend",
    startingGbp: "GBP 550 / mo + ad spend",
  },
};

export const Route = createFileRoute("/offer")({
  validateSearch: (search: Record<string, unknown>): { track?: OfferTrackKey } => {
    const raw = typeof search["track"] === "string" ? search["track"].toLowerCase() : "";
    if (raw === "seo" || raw === "ads" || raw === "web") {
      return { track: raw };
    }
    return {};
  },
  head: () => {
    const title = "Get More Leads With AYMO Digital | Free Strategy Call";
    const description =
      "Distraction-free project planning for Websites, Shopify, SEO, and Meta Ads in Islamabad, Pakistan, UK & UAE. Transparent timelines and full ownership.";
    const canonical = buildAbsoluteUrl("/offer");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        { property: "og:image", content: buildAbsoluteUrl("/aymo-logo.png") },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: MetaOfferLandingPage,
});

function MetaOfferLandingPage() {
  const { track: initialTrack } = Route.useSearch();
  const { brand } = useBrandSettings();
  const { settings } = useSiteSettings();
  const [selectedTrack, setSelectedTrack] = useState<OfferTrackKey>(initialTrack ?? "web");
  const [currency, setCurrency] = useState<"PKR" | "GBP">("PKR");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [business, setBusiness] = useState("");
  const [goal, setGoal] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const active = OFFER_TRACKS[selectedTrack];
  const waNumber = brand.whatsapp_number?.trim() || settings.whatsapp_number?.trim() || "";
  const phoneNumber = brand.business_phone?.trim() || settings.phone_primary?.trim() || "";
  const waUrl = waNumber
    ? buildDynamicWhatsAppUrl(
        waNumber,
        `Hi AYMO Digital, I saw your *${active.serviceName}* offer page and want to get a quote & free audit.`,
      )
    : "";

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    if (!name.trim() || !phone.trim()) {
      setErrorMsg("Please enter your name and WhatsApp / phone number.");
      return;
    }

    setSubmitting(true);
    try {
      const cleanName = name.trim().slice(0, 200);
      const cleanPhone = phone.trim().slice(0, 50);
      const cleanEmail = (email.trim().toLowerCase() || `lead-${Date.now()}@aymo-offer.local`).slice(0, 320);
      const cleanCompany = business.trim().slice(0, 200) || null;
      const notes = appendAttributionNote(
        `Offer Track: ${active.serviceName}\nPreferred Market: ${currency}\nDetails: ${goal.trim() || "Requested callback from /offer"}`,
      ).slice(0, 5000);

      const { error: bookErr } = await supabase.from("bookings").insert({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        company: cleanCompany,
        service: active.serviceName,
        notes,
        status: "new",
        is_read: false,
      });

      const { error: msgErr } = await supabase.from("contact_messages").insert({
        name: cleanName,
        email: cleanEmail,
        subject: `Offer Lead (${active.label}): ${cleanName}`.slice(0, 300),
        message: notes,
      });

      if (bookErr && msgErr) {
        setErrorMsg("Could not submit your request right now. Please tap WhatsApp below for an instant reply.");
        toast.error("Submission failed. Please try WhatsApp.");
        return;
      }

      if (!bookErr) {
        track(ANALYTICS_EVENTS.BOOKING_SUBMIT, {
          service: active.serviceName,
          source: "/offer",
        });
      }
      trackMetaLead({
        leadSource: `offer_${selectedTrack}`,
        serviceName: active.serviceName,
        serviceSlug: `offer-${selectedTrack}`,
      });

      setSubmitted(true);
      toast.success("Request received! Our team will contact you shortly.");
    } catch {
      setErrorMsg("Network error. Please message us directly on WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  };

  const schemas = [
    buildWebPageSchema({
      path: "/offer",
      title: "Get More Leads With AYMO Digital | Free Strategy Call",
      description:
        "Focused conversion page for Websites, Shopify, SEO, and Meta Ads from AYMO Digital.",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Offer", path: "/offer" },
    ]),
  ];

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-espresso">
      <JsonLd data={schemas} />

      {/* Minimal Distraction-Free Header */}
      <header className="sticky top-0 z-30 border-b border-espresso/10 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <Link to="/" className="flex items-center gap-2">
            <img
              src="/aymo-logo.png"
              alt="AYMO Digital logo"
              className="h-8 w-auto object-contain"
            />
            <span className="font-display text-sm font-extrabold tracking-tight text-espresso sm:text-base">
              AYMO <span className="text-primary">DIGITAL</span>
            </span>
          </Link>

          <div className="flex items-center gap-2">
            {phoneNumber && (
              <a
                href={buildTelHref(phoneNumber)}
                className="hidden items-center gap-1.5 rounded-full border border-espresso/15 bg-white px-3.5 py-2 text-xs font-bold text-espresso hover:border-primary sm:inline-flex"
              >
                <Phone className="size-3.5 text-primary" />
                {phoneNumber}
              </a>
            )}
            {waUrl && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366] px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-[#1fb858]"
              >
                <WhatsAppIcon className="size-3.5" />
                WhatsApp
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Hero + Inline Conversion Form */}
      <section className="border-b border-espresso/10 bg-gradient-to-b from-white via-[#FAF8F5] to-[#F3EDE4]/60 py-10 sm:py-16">
        <div className="mx-auto grid max-w-6xl items-start gap-10 px-4 sm:px-6 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            {/* Track Switcher */}
            <div className="inline-flex flex-wrap gap-1.5 rounded-full border border-espresso/12 bg-white p-1 shadow-xs">
              {(["web", "seo", "ads"] as OfferTrackKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setSelectedTrack(key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                    selectedTrack === key
                      ? "bg-espresso text-white shadow-sm"
                      : "text-espresso/75 hover:text-espresso"
                  }`}
                >
                  {OFFER_TRACKS[key].label}
                </button>
              ))}
            </div>

            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-primary">
              <Sparkles className="size-3.5" /> {active.eyebrow}
            </p>
            <h1 className="font-display text-3xl font-extrabold leading-[1.08] tracking-tight text-espresso sm:text-5xl">
              {active.headline} <span className="text-primary">{active.highlight}</span>
            </h1>
            <p className="max-w-xl text-sm leading-7 text-muted-foreground sm:text-base">
              {active.subhead}
            </p>

            <div className="grid gap-2.5 pt-1 sm:grid-cols-2">
              {active.deliverables.map((item) => (
                <div
                  key={item}
                  className="flex items-start gap-2 rounded-xl border border-espresso/10 bg-white/80 p-3 text-xs font-semibold text-espresso"
                >
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  <span>{item}</span>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5 font-semibold text-espresso">
                <ShieldCheck className="size-4 text-emerald-600" />
                {active.timeline}
              </span>
              <div className="inline-flex items-center gap-1 rounded-full border border-espresso/15 bg-white p-0.5 text-[11px] font-bold">
                <button
                  type="button"
                  onClick={() => setCurrency("PKR")}
                  className={`rounded-full px-2.5 py-0.5 ${currency === "PKR" ? "bg-espresso text-white" : "text-espresso/70"}`}
                >
                  PKR
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency("GBP")}
                  className={`rounded-full px-2.5 py-0.5 ${currency === "GBP" ? "bg-espresso text-white" : "text-espresso/70"}`}
                >
                  GBP
                </button>
              </div>
              <span className="font-bold text-espresso">
                From {currency === "PKR" ? active.startingPkr : active.startingGbp}
              </span>
            </div>
          </div>

          {/* Focused Lead Capture Card */}
          <div className="rounded-3xl border border-espresso/15 bg-white p-6 shadow-xl sm:p-7 lg:col-span-5">
            {submitted ? (
              <div className="space-y-4 py-8 text-center">
                <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-700">
                  <CheckCircle2 className="size-7" />
                </div>
                <h2 className="font-display text-2xl font-extrabold text-espresso">
                  Request Confirmed
                </h2>
                <p className="text-sm text-muted-foreground">
                  Thank you, <strong>{name}</strong>. Our team received your{" "}
                  <strong>{active.serviceName}</strong> inquiry and will reach out shortly.
                </p>
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 text-sm font-bold text-white hover:bg-[#1fb858]"
                  >
                    <WhatsAppIcon className="size-4" />
                    Message Us Immediately on WhatsApp
                  </a>
                )}
              </div>
            ) : (
              <form onSubmit={(e) => void handleSubmit(e)} className="space-y-3.5">
                <div>
                  <h2 className="font-display text-xl font-extrabold text-espresso">
                    Claim Your Free Audit &amp; Quote
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Takes 30 seconds. Get a clear plan &amp; realistic quote — zero pressure.
                  </p>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-espresso">Full Name *</label>
                  <input
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ali Raza"
                    className="h-11 w-full rounded-xl border border-espresso/15 bg-background px-3.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-espresso">
                    WhatsApp / Phone Number *
                  </label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 0000000"
                    className="h-11 w-full rounded-xl border border-espresso/15 bg-background px-3.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-bold text-espresso">Business Name</label>
                    <input
                      value={business}
                      onChange={(e) => setBusiness(e.target.value)}
                      placeholder="Your Brand"
                      className="h-10 w-full rounded-xl border border-espresso/15 bg-background px-3 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-bold text-espresso">Email (Optional)</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@company.com"
                      className="h-10 w-full rounded-xl border border-espresso/15 bg-background px-3 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-espresso">
                    What do you want to achieve?
                  </label>
                  <textarea
                    rows={2}
                    value={goal}
                    onChange={(e) => setGoal(e.target.value)}
                    placeholder="Website URL or quick note about your goal..."
                    className="w-full rounded-xl border border-espresso/15 bg-background p-3 text-xs outline-none focus:border-primary focus:ring-2 focus:ring-primary/15"
                  />
                </div>

                {errorMsg && (
                  <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">
                    {errorMsg}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-espresso text-sm font-bold text-white shadow-md transition hover:bg-cocoa disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="size-4 animate-spin" /> Sending...
                    </>
                  ) : (
                    <>
                      Get My Free Plan <ArrowRight className="size-4" />
                    </>
                  )}
                </button>

                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-[#25D366] text-xs font-bold text-white transition hover:bg-[#1fb858]"
                  >
                    <WhatsAppIcon className="size-4" /> Or Chat Instantly on WhatsApp
                  </a>
                )}

                <p className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
                  <Lock className="size-3" /> Private &amp; secure. No spam, ever.
                </p>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* Problem vs Solution */}
      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-red-200/70 bg-red-50/40 p-6">
            <h2 className="font-display text-lg font-bold text-espresso">Common Problems We Fix</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-espresso/85">
              {active.painPoints.map((p) => (
                <li key={p} className="flex items-start gap-2">
                  <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-red-500" />
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6">
            <h2 className="font-display text-lg font-bold text-espresso">What You Get With AYMO</h2>
            <ul className="mt-4 space-y-2.5 text-sm text-espresso/85">
              {active.deliverables.map((d) => (
                <li key={d} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Real Admin-uploaded Videos, Proofs & Verified Channels */}
      <FounderIntroVideoSection />
      <BeforeAfterProofSection />
      <ClientVideoTestimonialsSection />
      <VerifiedProfilesStrip />

      {/* Minimal Footer */}
      <footer className="border-t border-espresso/10 bg-white py-8 text-center text-xs text-muted-foreground">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
          <p>&copy; 2026 AYMO DIGITAL. All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <Link to="/" className="hover:text-espresso">Main Site</Link>
            <Link to="/privacy" className="hover:text-espresso">Privacy</Link>
            <Link to="/terms" className="hover:text-espresso">Terms</Link>
            <Link to="/contact" className="hover:text-espresso">Contact</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
