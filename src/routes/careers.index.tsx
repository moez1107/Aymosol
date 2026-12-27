import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  Clock,
  DollarSign,
  Globe,
  Loader2,
  MapPin,
  Search,
  Sparkles,
} from "lucide-react";
import { SiteFooter, SiteHeader } from "@/components/site";
import { JsonLd } from "@/components/seo/JsonLd";
import { DEFAULT_JOB_OPENINGS, type JobOpening } from "@/lib/careers-helpers";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";

export const Route = createFileRoute("/careers/")({
  head: () => {
    const title = "Careers & Open Positions — Join AYMO Digital";
    const description =
      "Explore open engineering, performance marketing, SEO, and design roles at AYMO Digital. Open any position for full details and apply directly with your CV.";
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
  component: CareersIndexPage,
});

function CareersIndexPage() {
  const [jobs, setJobs] = useState<JobOpening[]>(DEFAULT_JOB_OPENINGS);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("all");
  const [workMode, setWorkMode] = useState("all");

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
              clients. Select any open position below to view the full role breakdown and submit
              your application directly.
            </p>
          </div>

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

        {/* Filters + Listings */}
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
                Try clearing filters or reach out via our contact page.
              </p>
            </div>
          ) : (
            <div className="mt-4 grid gap-4">
              {filtered.map((job) => (
                <article
                  key={job.id}
                  className="group rounded-2xl border border-border bg-card p-5 sm:p-6 transition hover:border-primary/40 hover:shadow-md"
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
                        <Link
                          to="/careers/$slug"
                          params={{ slug: job.slug }}
                          className="transition-colors hover:text-primary"
                        >
                          {job.title}
                        </Link>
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
                      <Link
                        to="/careers/$slug"
                        params={{ slug: job.slug }}
                        className="inline-flex h-10 items-center rounded-xl border border-border bg-background px-4 text-xs font-bold text-espresso transition hover:border-primary/40 hover:text-primary"
                      >
                        View Full Role
                      </Link>
                      <Link
                        to="/careers/$slug"
                        params={{ slug: job.slug }}
                        hash="apply"
                        className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-espresso px-5 text-xs font-extrabold text-white transition hover:bg-primary"
                      >
                        Apply Now
                        <ArrowRight className="size-3.5" />
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
