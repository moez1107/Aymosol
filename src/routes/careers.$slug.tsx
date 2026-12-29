import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  DollarSign,
  Loader2,
  MapPin,
  Share2,
} from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { JobApplicationForm } from "@/components/careers/JobApplicationForm";
import { DEFAULT_JOB_OPENINGS, type JobOpening } from "@/lib/careers-helpers";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import { toast } from "sonner";

export const Route = createFileRoute("/careers/$slug")({
  head: ({ params }) => {
    const matched = DEFAULT_JOB_OPENINGS.find(
      (j) => j.slug === params.slug || j.id === params.slug,
    );
    const title = matched
      ? `${matched.title} — Careers | AYMO Digital`
      : "Open Position — Careers | AYMO Digital";
    const description =
      matched?.summary ||
      "View full responsibilities, requirements, compensation, and apply directly with your CV at AYMO Digital.";
    const canonical = buildAbsoluteUrl(`/careers/${params.slug}`);
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: CareerDetailPage,
});

function CareerDetailPage() {
  const { slug } = Route.useParams();
  const initialDefault =
    DEFAULT_JOB_OPENINGS.find((j) => j.slug === slug || j.id === slug) ?? null;

  const [job, setJob] = useState<JobOpening | null>(initialDefault);
  const [relatedJobs, setRelatedJobs] = useState<JobOpening[]>(() =>
    DEFAULT_JOB_OPENINGS.filter((j) => j.slug !== slug && j.id !== slug).slice(0, 3),
  );
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);

    fetch(`/api/careers/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        const json = (await res.json()) as {
          ok?: boolean;
          job?: JobOpening;
          relatedJobs?: JobOpening[];
        };
        if (!active) return;
        if (!res.ok || !json?.ok || !json.job) {
          setJob(null);
          setNotFound(true);
          return;
        }
        setJob(json.job);
        setRelatedJobs(json.relatedJobs ?? []);
        document.title = `${json.job.title} — Careers | AYMO Digital`;
      })
      .catch(() => {
        if (!active) return;
        if (!initialDefault) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (typeof window !== "undefined" && window.location.hash === "#apply" && job) {
      setTimeout(() => {
        document.getElementById("apply")?.scrollIntoView({ behavior: "smooth" });
      }, 120);
    }
  }, [job]);

  async function handleShareLink() {
    const shareUrl = typeof window !== "undefined" ? window.location.href : buildAbsoluteUrl(`/careers/${slug}`);
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      toast.success("Job link copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy link automatically.");
    }
  }

  return (
    <>
      {job && (
        <JsonLd
          data={[
            buildWebPageSchema({
              path: `/careers/${job.slug}`,
              title: `${job.title} — AYMO Digital Careers`,
              description: job.summary,
            }),
            buildBreadcrumbSchema([
              { name: "Home", path: "/" },
              { name: "Careers", path: "/careers" },
              { name: job.title, path: `/careers/${job.slug}` },
            ]),
            {
              "@context": "https://schema.org",
              "@type": "JobPosting",
              title: job.title,
              description: [
                job.summary,
                job.responsibilities.length ? `Responsibilities: ${job.responsibilities.join("; ")}` : "",
                job.requirements.length ? `Requirements: ${job.requirements.join("; ")}` : "",
              ]
                .filter(Boolean)
                .join("\n"),
              datePosted: job.createdAt.slice(0, 10),
              ...(job.deadline ? { validThrough: job.deadline } : {}),
              employmentType: job.employmentType.toUpperCase().replace("-", "_"),
              hiringOrganization: {
                "@type": "Organization",
                name: "AYMO Digital",
                sameAs: "https://www.aymo.digital",
              },
              jobLocationType: job.workMode === "remote" ? "TELECOMMUTE" : undefined,
              jobLocation: {
                "@type": "Place",
                address: {
                  "@type": "PostalAddress",
                  addressLocality: job.location,
                  addressCountry: "PK",
                },
              },
            },
          ]}
        />
      )}

      <SiteHeader />

      <main className="min-h-screen bg-background pt-28 pb-24">
        <div className="mx-auto max-w-6xl px-5">
          {/* Breadcrumb */}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/careers"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground transition hover:text-primary"
            >
              <ArrowLeft className="size-3.5" />
              Back to All Open Positions
            </Link>

            {job && (
              <button
                type="button"
                onClick={handleShareLink}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-bold text-espresso transition hover:border-primary/40 hover:text-primary"
              >
                {copied ? <Check className="size-3.5 text-emerald-600" /> : <Share2 className="size-3.5" />}
                {copied ? "Copied Link" : "Copy Job Link"}
              </button>
            )}
          </div>

          {loading && !job ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-border bg-card py-24 text-center">
              <Loader2 className="size-7 animate-spin text-primary" />
              <p className="mt-3 text-sm font-semibold text-muted-foreground">
                Loading job details...
              </p>
            </div>
          ) : notFound || !job ? (
            <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center">
              <Briefcase className="mx-auto size-10 text-muted-foreground/60" />
              <h1 className="mt-4 font-display text-2xl font-extrabold text-espresso">
                Position Not Available
              </h1>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                This opening may have been filled, paused, or removed. Browse all currently active
                roles on our Careers board.
              </p>
              <Link
                to="/careers"
                className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-espresso px-6 text-xs font-extrabold text-white transition hover:bg-primary"
              >
                View Open Positions
                <ArrowRight className="size-4" />
              </Link>
            </div>
          ) : (
            <>
              {/* Hero Summary Card */}
              <section className="rounded-3xl border border-border bg-card p-6 sm:p-9 shadow-sm">
                <div className="flex flex-wrap items-center gap-2.5 text-xs font-extrabold">
                  <span className="uppercase tracking-widest text-primary">{job.department}</span>
                  <span className="text-border">•</span>
                  <span className="capitalize text-muted-foreground">{job.workMode}</span>
                  <span className="text-border">•</span>
                  <span className="capitalize text-muted-foreground">{job.employmentType}</span>
                </div>

                <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-espresso sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                  {job.title}
                </h1>

                <p className="mt-4 max-w-3xl text-base leading-relaxed text-muted-foreground">
                  {job.summary}
                </p>

                <div className="mt-6 grid grid-cols-2 gap-3 border-t border-border pt-6 sm:grid-cols-4">
                  <div className="rounded-xl bg-background/80 border border-border/70 p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      <MapPin className="size-3.5 text-primary" /> Location
                    </div>
                    <div className="mt-1 text-xs font-extrabold text-espresso">{job.location}</div>
                  </div>
                  <div className="rounded-xl bg-background/80 border border-border/70 p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      <Building2 className="size-3.5 text-primary" /> Experience
                    </div>
                    <div className="mt-1 text-xs font-extrabold text-espresso">
                      {job.experienceLevel}
                    </div>
                  </div>
                  <div className="rounded-xl bg-background/80 border border-border/70 p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      <DollarSign className="size-3.5 text-emerald-600" /> Compensation
                    </div>
                    <div className="mt-1 text-xs font-extrabold text-espresso">
                      {job.salaryRange || `Competitive (${job.currency})`}
                    </div>
                  </div>
                  <div className="rounded-xl bg-background/80 border border-border/70 p-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                      {job.deadline ? (
                        <Calendar className="size-3.5 text-amber-600" />
                      ) : (
                        <Clock className="size-3.5 text-primary" />
                      )}
                      {job.deadline ? "Deadline" : "Hiring Status"}
                    </div>
                    <div className="mt-1 text-xs font-extrabold text-espresso">
                      {job.deadline || "Actively Reviewing"}
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex flex-wrap items-center gap-3">
                  <a
                    href="#apply"
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-espresso px-6 text-xs font-extrabold text-white transition hover:bg-primary"
                  >
                    Apply for This Role
                    <ArrowRight className="size-4" />
                  </a>
                  <button
                    type="button"
                    onClick={handleShareLink}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-border bg-background px-5 text-xs font-bold text-espresso transition hover:border-primary/40"
                  >
                    <Share2 className="size-3.5" />
                    Share Opening
                  </button>
                </div>
              </section>

              {/* Main 2-Column Body: Details + Inline Application Form */}
              <div className="mt-10 grid gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
                {/* Left Column: Full Role Breakdown */}
                <div className="space-y-8">
                  {job.responsibilities.length > 0 && (
                    <section className="rounded-2xl border border-border bg-card p-6 sm:p-7">
                      <h2 className="font-display text-xl font-extrabold text-espresso">
                        Key Responsibilities
                      </h2>
                      <ul className="mt-4 space-y-3 text-sm leading-relaxed text-foreground/85">
                        {job.responsibilities.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {job.requirements.length > 0 && (
                    <section className="rounded-2xl border border-border bg-card p-6 sm:p-7">
                      <h2 className="font-display text-xl font-extrabold text-espresso">
                        Requirements &amp; Qualifications
                      </h2>
                      <ul className="mt-4 space-y-3 text-sm leading-relaxed text-foreground/85">
                        {job.requirements.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  {job.benefits.length > 0 && (
                    <section className="rounded-2xl border border-border bg-card p-6 sm:p-7">
                      <h2 className="font-display text-xl font-extrabold text-espresso">
                        What You&apos;ll Get
                      </h2>
                      <ul className="mt-4 space-y-2.5 text-sm leading-relaxed text-foreground/85">
                        {job.benefits.map((item, idx) => (
                          <li key={idx} className="flex items-start gap-2.5">
                            <Check className="mt-0.5 size-4 shrink-0 text-primary" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}

                  <section className="rounded-2xl border border-border bg-secondary/40 p-6">
                    <h2 className="text-sm font-extrabold uppercase tracking-wider text-espresso">
                      Our Hiring Process
                    </h2>
                    <div className="mt-4 grid gap-3 sm:grid-cols-3 text-xs">
                      <div className="rounded-xl border border-border bg-card p-3.5">
                        <div className="font-black text-primary">01</div>
                        <div className="mt-1 font-extrabold text-espresso">Application Review</div>
                        <p className="mt-1 text-muted-foreground">
                          Direct team review within 3–5 business days.
                        </p>
                      </div>
                      <div className="rounded-xl border border-border bg-card p-3.5">
                        <div className="font-black text-primary">02</div>
                        <div className="mt-1 font-extrabold text-espresso">Practical Call</div>
                        <p className="mt-1 text-muted-foreground">
                          Short conversation around real work &amp; outcomes.
                        </p>
                      </div>
                      <div className="rounded-xl border border-border bg-card p-3.5">
                        <div className="font-black text-primary">03</div>
                        <div className="mt-1 font-extrabold text-espresso">Offer &amp; Day 1</div>
                        <p className="mt-1 text-muted-foreground">
                          Clear compensation, fast decision &amp; onboarding.
                        </p>
                      </div>
                    </div>
                  </section>
                </div>

                {/* Right Column: Sticky Full Application Form */}
                <aside
                  id="apply"
                  className="scroll-mt-28 rounded-3xl border border-border bg-card p-6 sm:p-7 shadow-sm lg:sticky lg:top-24"
                >
                  <div className="mb-5 border-b border-border pb-4">
                    <p className="text-[11px] font-extrabold uppercase tracking-widest text-primary">
                      Direct Application
                    </p>
                    <h2 className="mt-1 font-display text-2xl font-extrabold text-espresso">
                      Apply for This Role
                    </h2>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Complete your details below and attach your CV (PDF, DOC, or DOCX — max 5 MB).
                    </p>
                  </div>
                  <JobApplicationForm job={job} />
                </aside>
              </div>

              {/* Other Open Roles */}
              {relatedJobs.length > 0 && (
                <section className="mt-16 border-t border-border pt-12">
                  <div className="flex items-center justify-between gap-4">
                    <h2 className="font-display text-2xl font-extrabold text-espresso">
                      Other Open Positions
                    </h2>
                    <Link
                      to="/careers"
                      className="text-xs font-bold text-primary hover:underline"
                    >
                      View all →
                    </Link>
                  </div>
                  <div className="mt-6 grid gap-4 md:grid-cols-3">
                    {relatedJobs.map((rj) => (
                      <Link
                        key={rj.id}
                        to="/careers/$slug"
                        params={{ slug: rj.slug }}
                        className="group rounded-2xl border border-border bg-card p-5 transition hover:border-primary/40 hover:shadow-md"
                      >
                        <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
                          {rj.department} · {rj.workMode}
                        </p>
                        <h3 className="mt-2 font-display text-base font-extrabold text-espresso group-hover:text-primary transition-colors">
                          {rj.title}
                        </h3>
                        <p className="mt-2 text-xs text-muted-foreground line-clamp-2">
                          {rj.summary}
                        </p>
                        <p className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-espresso group-hover:text-primary">
                          Open role <ArrowRight className="size-3.5" />
                        </p>
                      </Link>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </div>
      </main>

      <SiteFooter />
    </>
  );
}
