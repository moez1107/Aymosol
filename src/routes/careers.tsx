import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from "react";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  DollarSign,
  FileText,
  Globe,
  Loader2,
  MapPin,
  Search,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  DEFAULT_JOB_OPENINGS,
  MAX_CV_BYTES,
  validateCvFile,
  type JobOpening,
} from "@/lib/careers-helpers";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import { toast } from "sonner";

export const Route = createFileRoute("/careers")({
  head: () => {
    const title = "Careers & Open Positions — Join AYMO Digital";
    const description =
      "Explore open engineering, performance marketing, SEO, and design roles at AYMO Digital. Apply directly with your portfolio and CV.";
    const canonical = buildAbsoluteUrl("/careers");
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
  component: CareersPage,
});

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function CareersPage() {
  const [jobs, setJobs] = useState<JobOpening[]>(DEFAULT_JOB_OPENINGS);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("all");
  const [workMode, setWorkMode] = useState("all");
  const [selectedJob, setSelectedJob] = useState<JobOpening | null>(null);
  const [applyingJob, setApplyingJob] = useState<JobOpening | null>(null);

  useEffect(() => {
    let active = true;
    fetch("/api/careers/")
      .then((r) => r.json())
      .then((json: { ok?: boolean; jobs?: JobOpening[] }) => {
        if (active && json?.ok && Array.isArray(json.jobs)) {
          setJobs(json.jobs);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const departments = useMemo(() => {
    const set = new Set<string>();
    jobs.forEach((j) => set.add(j.department));
    return ["all", ...Array.from(set)];
  }, [jobs]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return jobs.filter((job) => {
      if (department !== "all" && job.department !== department) return false;
      if (workMode !== "all" && job.workMode !== workMode) return false;
      if (!q) return true;
      return (
        job.title.toLowerCase().includes(q) ||
        job.department.toLowerCase().includes(q) ||
        job.summary.toLowerCase().includes(q) ||
        job.location.toLowerCase().includes(q)
      );
    });
  }, [jobs, search, department, workMode]);

  return (
    <>
      <JsonLd
        data={[
          buildWebPageSchema({
            path: "/careers",
            title: "Careers & Open Positions — AYMO Digital",
            description:
              "Explore open engineering, performance marketing, and SEO roles at AYMO Digital.",
          }),
          buildBreadcrumbSchema([
            { name: "Home", path: "/" },
            { name: "Careers", path: "/careers" },
          ]),
        ]}
      />
      <SiteHeader />

      <main className="min-h-screen bg-background pt-28 pb-20">
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-5">
          <div className="max-w-3xl">
            <p className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.16em] text-primary">
              <Sparkles className="size-3.5" />
              Careers at AYMO Digital
            </p>
            <h1 className="mt-3 font-display text-4xl font-extrabold tracking-tight text-espresso sm:text-5xl">
              Build high-leverage systems with{" "}
              <span className="text-primary">real ownership.</span>
            </h1>
            <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">
              We operate from Pakistan HQ serving ambitious local businesses and UK/US international
              clients. Zero corporate bloat — just sharp engineers, marketers, and strategists who
              ship measurable outcomes.
            </p>
          </div>

          {/* Culture Highlights */}
          <div className="mt-10 grid gap-4 sm:grid-cols-3">
            {[
              {
                icon: Globe,
                title: "Global + Local Exposure",
                desc: "Ship production SaaS, restaurant OS platforms, and performance campaigns across PK, UK & US.",
              },
              {
                icon: Clock,
                title: "Hybrid & Remote Flexibility",
                desc: "Outcome-driven sprints with clear ownership — no micromanagement or busywork.",
              },
              {
                icon: DollarSign,
                title: "Performance Rewards",
                desc: "Competitive base compensation plus milestone & retention bonuses tied directly to shipped value.",
              },
            ].map((card) => (
              <div
                key={card.title}
                className="rounded-2xl border border-border bg-card p-5 shadow-xs"
              >
                <div className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <card.icon className="size-5" />
                </div>
                <h2 className="mt-3 text-sm font-extrabold text-espresso">{card.title}</h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{card.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Filters + Job Listings */}
        <section className="mx-auto mt-14 max-w-6xl px-5">
          <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search role, skill, or city..."
                className="h-10 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="h-10 rounded-xl border border-border bg-background px-3 text-sm font-medium focus:border-primary focus:outline-none"
            >
              {departments.map((d) => (
                <option key={d} value={d}>
                  {d === "all" ? "All Departments" : d}
                </option>
              ))}
            </select>

            <select
              value={workMode}
              onChange={(e) => setWorkMode(e.target.value)}
              className="h-10 rounded-xl border border-border bg-background px-3 text-sm font-medium focus:border-primary focus:outline-none"
            >
              <option value="all">All Work Modes</option>
              <option value="onsite">On-site</option>
              <option value="hybrid">Hybrid</option>
              <option value="remote">Remote</option>
            </select>
          </div>

          <div className="mt-6 flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span>
              Showing {filtered.length} open {filtered.length === 1 ? "position" : "positions"}
            </span>
            {loading && (
              <span className="inline-flex items-center gap-1.5">
                <Loader2 className="size-3.5 animate-spin" /> Syncing openings...
              </span>
            )}
          </div>

          {filtered.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-border bg-card p-12 text-center">
              <Briefcase className="mx-auto size-8 text-muted-foreground/60" />
              <h3 className="mt-3 text-base font-bold text-espresso">No matching roles found</h3>
              <p className="mt-1 text-xs text-muted-foreground">
                Try clearing filters or send your portfolio to careers@aymo.digital.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid gap-4">
              {filtered.map((job) => (
                <article
                  key={job.id}
                  className="rounded-2xl border border-border bg-card p-5 sm:p-6 transition hover:border-primary/40 hover:shadow-md"
                >
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                        <span className="text-primary uppercase tracking-wider">
                          {job.department}
                        </span>
                        <span className="text-border">•</span>
                        <span className="capitalize text-muted-foreground">{job.workMode}</span>
                        <span className="text-border">•</span>
                        <span className="capitalize text-muted-foreground">
                          {job.employmentType}
                        </span>
                      </div>
                      <h3 className="font-display text-xl font-extrabold text-espresso">
                        {job.title}
                      </h3>
                      <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
                        {job.summary}
                      </p>
                      <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-semibold text-foreground/80">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="size-3.5 text-primary" />
                          {job.location}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Building2 className="size-3.5 text-primary" />
                          {job.experienceLevel}
                        </span>
                        {job.salaryRange && (
                          <span className="inline-flex items-center gap-1.5">
                            <DollarSign className="size-3.5 text-emerald-600" />
                            {job.salaryRange}
                          </span>
                        )}
                        {job.deadline && (
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="size-3.5 text-amber-600" />
                            Apply by {job.deadline}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setSelectedJob(job)}
                        className="h-10 rounded-xl border border-border bg-background px-4 text-xs font-bold text-espresso transition hover:border-primary/40 hover:text-primary"
                      >
                        View Details
                      </button>
                      <button
                        type="button"
                        onClick={() => setApplyingJob(job)}
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-espresso px-5 text-xs font-extrabold text-white transition hover:bg-primary"
                      >
                        Apply Now
                        <ArrowRight className="size-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Role Details Drawer / Modal */}
      {selectedJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          onClick={() => setSelectedJob(null)}
        >
          <div
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-primary">
                  {selectedJob.department} · {selectedJob.workMode}
                </p>
                <h2 className="mt-1 font-display text-2xl font-extrabold text-espresso">
                  {selectedJob.title}
                </h2>
                <p className="mt-1 text-xs font-semibold text-muted-foreground">
                  {selectedJob.location} · {selectedJob.experienceLevel}
                  {selectedJob.salaryRange ? ` · ${selectedJob.salaryRange}` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="rounded-xl border border-border p-2 text-muted-foreground hover:text-espresso"
                aria-label="Close details"
              >
                <X className="size-4" />
              </button>
            </div>

            <div className="mt-5 space-y-6 text-sm">
              <p className="leading-relaxed text-foreground/90">{selectedJob.summary}</p>

              {selectedJob.responsibilities.length > 0 && (
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-espresso">
                    Key Responsibilities
                  </h3>
                  <ul className="mt-2.5 space-y-2">
                    {selectedJob.responsibilities.map((r, i) => (
                      <li key={i} className="flex items-start gap-2 text-muted-foreground">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedJob.requirements.length > 0 && (
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-espresso">
                    What We&apos;re Looking For
                  </h3>
                  <ul className="mt-2.5 space-y-2">
                    {selectedJob.requirements.map((r, i) => (
                      <li key={i} className="flex items-start gap-2 text-muted-foreground">
                        <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedJob.benefits.length > 0 && (
                <div>
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-espresso">
                    Benefits &amp; Growth
                  </h3>
                  <ul className="mt-2.5 space-y-1.5">
                    {selectedJob.benefits.map((b, i) => (
                      <li key={i} className="text-muted-foreground">
                        • {b}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            <div className="mt-7 flex items-center justify-end gap-3 border-t border-border pt-5">
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="h-10 rounded-xl border border-border px-4 text-xs font-bold text-espresso"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = selectedJob;
                  setSelectedJob(null);
                  setApplyingJob(target);
                }}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-espresso px-6 text-xs font-extrabold text-white hover:bg-primary transition"
              >
                Apply for This Role
                <ArrowRight className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Advanced Application Form Modal */}
      {applyingJob && (
        <ApplicationModal job={applyingJob} onClose={() => setApplyingJob(null)} />
      )}

      <SiteFooter />
    </>
  );
}

function ApplicationModal({ job, onClose }: { job: JobOpening; onClose: () => void }) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [currentRole, setCurrentRole] = useState("");
  const [yearsExperience, setYearsExperience] = useState("2–4 years");
  const [expectedSalary, setExpectedSalary] = useState("");
  const [noticePeriod, setNoticePeriod] = useState("2 weeks");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [portfolioUrl, setPortfolioUrl] = useState("");
  const [coverLetter, setCoverLetter] = useState("");
  const [answers, setAnswers] = useState<string[]>(() =>
    job.screeningQuestions.map(() => ""),
  );
  const [cvFile, setCvFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmation, setConfirmation] = useState<{
    referenceCode: string;
    emailSent: boolean;
  } | null>(null);

  function pickFile(file: File | null) {
    if (!file) return;
    const check = validateCvFile({
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
    });
    if (!check.ok) {
      toast.error(check.error);
      return;
    }
    setCvFile(file);
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragActive(false);
    const f = e.dataTransfer.files?.[0] ?? null;
    pickFile(f);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!cvFile) {
      toast.error("Please upload your CV (PDF, DOC, or DOCX — max 5 MB).");
      return;
    }
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.set("jobId", job.id);
      fd.set("fullName", fullName);
      fd.set("email", email);
      fd.set("phone", phone);
      fd.set("city", city);
      fd.set("currentRole", currentRole);
      fd.set("yearsExperience", yearsExperience);
      fd.set("expectedSalary", expectedSalary);
      fd.set("noticePeriod", noticePeriod);
      fd.set("linkedinUrl", linkedinUrl);
      fd.set("portfolioUrl", portfolioUrl);
      fd.set("coverLetter", coverLetter);
      fd.set(
        "screeningAnswers",
        JSON.stringify(
          job.screeningQuestions.map((q, i) => ({ question: q, answer: answers[i] || "" })),
        ),
      );
      fd.set("cv", cvFile);

      const res = await fetch("/api/careers/", { method: "POST", body: fd });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        referenceCode?: string;
        emailSent?: boolean;
      };
      if (!res.ok || !json.ok || !json.referenceCode) {
        toast.error(json.error || "Could not submit your application. Please try again.");
        return;
      }
      setConfirmation({
        referenceCode: json.referenceCode,
        emailSent: Boolean(json.emailSent),
      });
      toast.success("Application submitted successfully!");
    } catch {
      toast.error("Network error while uploading your application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 sm:p-5 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border border-border bg-card p-5 sm:p-8 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
              Job Application
            </p>
            <h2 className="mt-1 font-display text-xl font-extrabold text-espresso sm:text-2xl">
              {job.title}
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {job.department} · {job.location} ({job.workMode})
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border p-2 text-muted-foreground hover:text-espresso"
            aria-label="Close application form"
          >
            <X className="size-4" />
          </button>
        </div>

        {confirmation ? (
          <div className="py-10 text-center">
            <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="size-9" />
            </div>
            <h3 className="mt-4 font-display text-2xl font-extrabold text-espresso">
              Application Received!
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
              Thank you for applying, <strong className="text-espresso">{fullName}</strong>. Our
              hiring team has your profile and CV for{" "}
              <strong className="text-espresso">{job.title}</strong>.
            </p>
            <div className="mx-auto mt-5 inline-flex flex-col rounded-2xl border border-border bg-background px-6 py-4 text-center">
              <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                Your Reference ID
              </span>
              <span className="mt-1 font-mono text-lg font-black text-primary">
                {confirmation.referenceCode}
              </span>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              {confirmation.emailSent
                ? `A confirmation email has been sent to ${email}.`
                : `Your application is saved under ${email}. Keep your reference ID handy for updates.`}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 h-11 rounded-xl bg-espresso px-7 text-sm font-extrabold text-white hover:bg-primary transition"
            >
              Back to Open Positions
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-6">
            {/* Personal Information */}
            <div>
              <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-espresso">
                1. Personal Details
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-foreground/80">
                    Full Name *
                  </label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Hamza Ahmed"
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-foreground/80">
                    Email Address *
                  </label>
                  <input
                    required
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-foreground/80">
                    Phone / WhatsApp *
                  </label>
                  <input
                    required
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+92 300 1234567"
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-foreground/80">
                    City / Country *
                  </label>
                  <input
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Islamabad, Pakistan"
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Experience & Links */}
            <div>
              <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-espresso">
                2. Experience &amp; Compensation
              </h3>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold text-foreground/80">
                    Current / Last Role
                  </label>
                  <input
                    value={currentRole}
                    onChange={(e) => setCurrentRole(e.target.value)}
                    placeholder="e.g. Frontend Developer"
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-foreground/80">
                    Years of Experience *
                  </label>
                  <select
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                  >
                    <option>Fresh / Under 1 year</option>
                    <option>1–2 years</option>
                    <option>2–4 years</option>
                    <option>4–6 years</option>
                    <option>6+ years</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-foreground/80">
                    Expected Monthly Salary ({job.currency})
                  </label>
                  <input
                    value={expectedSalary}
                    onChange={(e) => setExpectedSalary(e.target.value)}
                    placeholder={job.currency === "PKR" ? "e.g. PKR 180,000" : `e.g. ${job.currency} 2,500`}
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-foreground/80">
                    Notice Period / Joining Time
                  </label>
                  <select
                    value={noticePeriod}
                    onChange={(e) => setNoticePeriod(e.target.value)}
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                  >
                    <option>Immediate</option>
                    <option>1 week</option>
                    <option>2 weeks</option>
                    <option>1 month</option>
                    <option>More than 1 month</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-foreground/80">
                    LinkedIn Profile URL
                  </label>
                  <input
                    value={linkedinUrl}
                    onChange={(e) => setLinkedinUrl(e.target.value)}
                    placeholder="https://linkedin.com/in/..."
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold text-foreground/80">
                    Portfolio / GitHub / Case Studies
                  </label>
                  <input
                    value={portfolioUrl}
                    onChange={(e) => setPortfolioUrl(e.target.value)}
                    placeholder="https://github.com/..."
                    className="h-10 w-full rounded-xl border border-border bg-background px-3 text-sm focus:border-primary focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* CV Upload */}
            <div>
              <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-espresso">
                3. Upload CV / Resume *
              </h3>
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition ${
                  dragActive
                    ? "border-primary bg-primary/5"
                    : cvFile
                      ? "border-emerald-400 bg-emerald-50/40"
                      : "border-border bg-background hover:border-primary/40"
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  className="hidden"
                  onChange={(e) => pickFile(e.target.files?.[0] ?? null)}
                />
                {cvFile ? (
                  <div className="flex flex-col items-center gap-1.5">
                    <FileText className="size-8 text-emerald-600" />
                    <p className="text-sm font-bold text-espresso">{cvFile.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(cvFile.size)} · Click to replace
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col items-center gap-1.5">
                    <Upload className="size-8 text-primary" />
                    <p className="text-sm font-bold text-espresso">
                      Drop your CV here or click to browse
                    </p>
                    <p className="text-xs text-muted-foreground">
                      PDF, DOC, or DOCX — maximum {Math.round(MAX_CV_BYTES / (1024 * 1024))} MB
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Screening Questions */}
            {job.screeningQuestions.length > 0 && (
              <div>
                <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-espresso">
                  4. Role Screening Questions
                </h3>
                <div className="space-y-4">
                  {job.screeningQuestions.map((q, idx) => (
                    <div key={idx}>
                      <label className="mb-1 block text-xs font-bold text-foreground/85">
                        {q}
                      </label>
                      <textarea
                        rows={2}
                        value={answers[idx] || ""}
                        onChange={(e) =>
                          setAnswers((prev) => {
                            const next = [...prev];
                            next[idx] = e.target.value;
                            return next;
                          })
                        }
                        placeholder="Share a concise, specific answer..."
                        className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Cover Letter */}
            <div>
              <label className="mb-1 block text-xs font-bold uppercase tracking-wider text-espresso">
                Short Cover Note (Optional)
              </label>
              <textarea
                rows={3}
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder="Tell us why you're excited to join AYMO Digital..."
                className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-border pt-4">
              <button
                type="button"
                onClick={onClose}
                className="h-11 rounded-xl border border-border px-5 text-xs font-bold text-espresso"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-espresso px-7 text-xs font-extrabold text-white transition hover:bg-primary disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="size-4 animate-spin" /> Submitting Application...
                  </>
                ) : (
                  <>
                    Submit Application
                    <ArrowRight className="size-4" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
