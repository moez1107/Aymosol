import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  Briefcase,
  Download,
  ExternalLink,
  Loader2,
  Mail,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Search,
  Star,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { adminAuthedFetch } from "@/lib/admin-auth-fetch";
import { confirmAction } from "@/components/ui/confirm-dialog";
import {
  APPLICATION_STAGES,
  type ApplicationStage,
  type JobApplication,
  type JobEmploymentType,
  type JobOpening,
  type JobStatus,
  type JobWorkMode,
} from "@/lib/careers-helpers";

export const Route = createFileRoute("/_authenticated/admin/careers")({
  head: () => ({
    meta: [
      { title: "Careers & Applicants (ATS) — AYMO DIGITAL Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminCareersPage,
});

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

const EMPTY_JOB_DRAFT = {
  title: "",
  department: "Engineering",
  location: "Islamabad / Rawalpindi, PK",
  workMode: "hybrid" as JobWorkMode,
  employmentType: "full-time" as JobEmploymentType,
  experienceLevel: "2–4 years",
  salaryRange: "",
  currency: "PKR" as "PKR" | "USD" | "GBP",
  deadline: "",
  status: "open" as JobStatus,
  summary: "",
  responsibilitiesText: "",
  requirementsText: "",
  benefitsText: "",
  screeningQuestionsText: "",
};

function AdminCareersPage() {
  const [tab, setTab] = useState<"jobs" | "applications">("applications");
  const [jobs, setJobs] = useState<JobOpening[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [editingJobId, setEditingJobId] = useState<string | null>(null);
  const [jobDraft, setJobDraft] = useState(EMPTY_JOB_DRAFT);
  const [savingJob, setSavingJob] = useState(false);

  const [stageFilter, setStageFilter] = useState<"all" | ApplicationStage>("all");
  const [search, setSearch] = useState("");
  const [selectedApp, setSelectedApp] = useState<JobApplication | null>(null);
  const [appNotes, setAppNotes] = useState("");
  const [appStage, setAppStage] = useState<ApplicationStage>("new");
  const [appRating, setAppRating] = useState(0);
  const [customEmailNote, setCustomEmailNote] = useState("");
  const [savingApp, setSavingApp] = useState(false);
  const [downloadingCv, setDownloadingCv] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminAuthedFetch("/api/admin/careers");
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        jobs?: JobOpening[];
        applications?: JobApplication[];
      };
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Could not load careers data.");
        return;
      }
      setJobs(json.jobs ?? []);
      setApplications(json.applications ?? []);
    } catch {
      toast.error("Failed to fetch careers data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  function openCreateJob() {
    setEditingJobId(null);
    setJobDraft(EMPTY_JOB_DRAFT);
    setJobModalOpen(true);
  }

  function openEditJob(job: JobOpening) {
    setEditingJobId(job.id);
    setJobDraft({
      title: job.title,
      department: job.department,
      location: job.location,
      workMode: job.workMode,
      employmentType: job.employmentType,
      experienceLevel: job.experienceLevel,
      salaryRange: job.salaryRange,
      currency: job.currency,
      deadline: job.deadline,
      status: job.status,
      summary: job.summary,
      responsibilitiesText: job.responsibilities.join("\n"),
      requirementsText: job.requirements.join("\n"),
      benefitsText: job.benefits.join("\n"),
      screeningQuestionsText: job.screeningQuestions.join("\n"),
    });
    setJobModalOpen(true);
  }

  async function handleSaveJob(e: FormEvent) {
    e.preventDefault();
    setSavingJob(true);
    try {
      const splitLines = (raw: string) =>
        raw
          .split("\n")
          .map((s) => s.trim())
          .filter(Boolean);

      const res = await adminAuthedFetch("/api/admin/careers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "save_job",
          job: {
            ...(editingJobId ? { id: editingJobId } : {}),
            title: jobDraft.title,
            department: jobDraft.department,
            location: jobDraft.location,
            workMode: jobDraft.workMode,
            employmentType: jobDraft.employmentType,
            experienceLevel: jobDraft.experienceLevel,
            salaryRange: jobDraft.salaryRange,
            currency: jobDraft.currency,
            deadline: jobDraft.deadline,
            status: jobDraft.status,
            summary: jobDraft.summary,
            responsibilities: splitLines(jobDraft.responsibilitiesText),
            requirements: splitLines(jobDraft.requirementsText),
            benefits: splitLines(jobDraft.benefitsText),
            screeningQuestions: splitLines(jobDraft.screeningQuestionsText),
          },
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Could not save job opening.");
        return;
      }
      toast.success(editingJobId ? "Job opening updated." : "New job opening published.");
      setJobModalOpen(false);
      await loadData();
    } catch {
      toast.error("Failed to save job opening.");
    } finally {
      setSavingJob(false);
    }
  }

  async function handleToggleJobStatus(job: JobOpening) {
    const nextStatus: JobStatus = job.status === "open" ? "paused" : "open";
    const res = await adminAuthedFetch("/api/admin/careers", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "set_job_status", id: job.id, status: nextStatus }),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !json.ok) {
      toast.error(json.error || "Could not update job status.");
      return;
    }
    toast.success(`Job marked as ${nextStatus}.`);
    await loadData();
  }

  async function handleDeleteJob(job: JobOpening) {
    const ok = await confirmAction({
      title: "Delete job opening?",
      description: `Remove "${job.title}" permanently from the public Careers board?`,
      confirmLabel: "Delete Job",
      destructive: true,
    });
    if (!ok) return;
    const res = await adminAuthedFetch("/api/admin/careers", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "delete_job", id: job.id }),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !json.ok) {
      toast.error(json.error || "Could not delete job.");
      return;
    }
    toast.success("Job opening deleted.");
    await loadData();
  }

  function openApplicant(app: JobApplication) {
    setSelectedApp(app);
    setAppNotes(app.internalNotes);
    setAppStage(app.stage);
    setAppRating(app.rating);
    setCustomEmailNote("");
  }

  async function handleSaveApplication(sendEmail: boolean) {
    if (!selectedApp) return;
    setSavingApp(true);
    try {
      const res = await adminAuthedFetch("/api/admin/careers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "update_application",
          id: selectedApp.id,
          stage: appStage,
          rating: appRating,
          internalNotes: appNotes,
          sendEmail,
          ...(customEmailNote.trim() ? { customMessage: customEmailNote.trim() } : {}),
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        emailSent?: boolean;
        application?: JobApplication;
      };
      if (!res.ok || !json.ok || !json.application) {
        toast.error(json.error || "Could not update candidate.");
        return;
      }
      setSelectedApp(json.application);
      setApplications((prev) =>
        prev.map((a) => (a.id === json.application!.id ? json.application! : a)),
      );
      toast.success(
        sendEmail
          ? json.emailSent
            ? "Stage updated & email sent to candidate!"
            : "Stage updated (configure Resend in Integrations to deliver emails)."
          : "Candidate record saved.",
      );
      if (sendEmail) setCustomEmailNote("");
    } catch {
      toast.error("Failed to update candidate.");
    } finally {
      setSavingApp(false);
    }
  }

  async function handleDownloadCv(app: JobApplication) {
    setDownloadingCv(true);
    try {
      const res = await adminAuthedFetch("/api/admin/careers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "download_cv", id: app.id }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        fileName?: string;
        mimeType?: string;
        dataBase64?: string;
      };
      if (!res.ok || !json.ok || !json.dataBase64) {
        toast.error(json.error || "CV file unavailable.");
        return;
      }
      const binary = atob(json.dataBase64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
      const blob = new Blob([bytes], { type: json.mimeType || "application/pdf" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = json.fileName || app.cv.fileName || "cv.pdf";
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Downloaded ${a.download}`);
    } catch {
      toast.error("Failed to download CV.");
    } finally {
      setDownloadingCv(false);
    }
  }

  async function handleDeleteApplication(app: JobApplication) {
    const ok = await confirmAction({
      title: "Delete candidate application?",
      description: `Permanently delete ${app.fullName}'s application and uploaded CV?`,
      confirmLabel: "Delete Application",
      destructive: true,
    });
    if (!ok) return;
    const res = await adminAuthedFetch("/api/admin/careers", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ action: "delete_application", id: app.id }),
    });
    const json = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !json.ok) {
      toast.error(json.error || "Could not delete application.");
      return;
    }
    setSelectedApp(null);
    setApplications((prev) => prev.filter((a) => a.id !== app.id));
    toast.success("Application removed.");
  }

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications.filter((a) => {
      if (stageFilter !== "all" && a.stage !== stageFilter) return false;
      if (!q) return true;
      return (
        a.fullName.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.jobTitle.toLowerCase().includes(q) ||
        a.referenceCode.toLowerCase().includes(q) ||
        a.city.toLowerCase().includes(q)
      );
    });
  }, [applications, stageFilter, search]);

  const openJobsCount = jobs.filter((j) => j.status === "open").length;
  const newAppsCount = applications.filter((a) => a.stage === "new").length;
  const interviewCount = applications.filter((a) => a.stage === "interview").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-foreground">
            Careers &amp; Applicant Tracking (ATS)
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage live job openings, review uploaded CVs, and email candidates on stage updates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/careers"
            target="_blank"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3.5 text-xs font-bold hover:border-primary/50"
          >
            <ExternalLink className="size-3.5" />
            Live Careers Board
          </Link>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-bold hover:border-primary/50"
          >
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreateJob}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-extrabold text-primary-foreground hover:opacity-90"
          >
            <Plus className="size-4" />
            Post New Job
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-semibold text-muted-foreground">Open Jobs</p>
          <p className="mt-1 text-2xl font-black">{openJobsCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-semibold text-muted-foreground">Total Applicants</p>
          <p className="mt-1 text-2xl font-black">{applications.length}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-semibold text-muted-foreground">New / Unreviewed</p>
          <p className="mt-1 text-2xl font-black text-sky-600">{newAppsCount}</p>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <p className="text-xs font-semibold text-muted-foreground">Interview Stage</p>
          <p className="mt-1 text-2xl font-black text-amber-600">{interviewCount}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-border pb-2">
        <button
          type="button"
          onClick={() => setTab("applications")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-extrabold transition ${
            tab === "applications"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <Users className="size-4" />
          Candidates ({applications.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("jobs")}
          className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-extrabold transition ${
            tab === "jobs"
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:bg-muted"
          }`}
        >
          <Briefcase className="size-4" />
          Job Openings ({jobs.length})
        </button>
      </div>

      {/* Candidates ATS Tab */}
      {tab === "applications" && (
        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search candidate, email, role, or ref ID..."
                className="h-9 w-full rounded-lg border border-border bg-card pl-9 pr-3 text-sm"
              />
            </div>
            <select
              value={stageFilter}
              onChange={(e) => setStageFilter(e.target.value as "all" | ApplicationStage)}
              className="h-9 rounded-lg border border-border bg-card px-3 text-xs font-bold"
            >
              <option value="all">All Stages</option>
              {APPLICATION_STAGES.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.label}
                </option>
              ))}
            </select>
          </div>

          {filteredApps.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center text-sm text-muted-foreground">
              No candidate applications match your filter yet.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-border bg-card">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-muted/40 font-bold uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Candidate</th>
                    <th className="px-4 py-3">Role</th>
                    <th className="px-4 py-3">Experience</th>
                    <th className="px-4 py-3">CV</th>
                    <th className="px-4 py-3">Stage</th>
                    <th className="px-4 py-3">Rating</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filteredApps.map((app) => {
                    const st = APPLICATION_STAGES.find((s) => s.id === app.stage);
                    return (
                      <tr key={app.id} className="hover:bg-muted/20">
                        <td className="px-4 py-3">
                          <div className="font-bold text-foreground">{app.fullName}</div>
                          <div className="text-[11px] text-muted-foreground">
                            {app.email} · {app.referenceCode}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-medium">{app.jobTitle}</td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {app.yearsExperience}
                          {app.expectedSalary ? ` · ${app.expectedSalary}` : ""}
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => handleDownloadCv(app)}
                            className="inline-flex items-center gap-1 font-bold text-primary hover:underline"
                          >
                            <Download className="size-3.5" />
                            {formatBytes(app.cv.sizeBytes)}
                          </button>
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-block rounded-md border px-2 py-0.5 text-[11px] font-bold ${st?.tone ?? ""}`}
                          >
                            {st?.label ?? app.stage}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((n) => (
                              <Star
                                key={n}
                                className={`size-3.5 ${
                                  n <= app.rating
                                    ? "fill-amber-400 text-amber-400"
                                    : "text-muted-foreground/30"
                                }`}
                              />
                            ))}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openApplicant(app)}
                            className="rounded-lg border border-border px-3 py-1.5 text-xs font-bold hover:border-primary/50"
                          >
                            Review
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Jobs CRUD Tab */}
      {tab === "jobs" && (
        <div className="grid gap-4">
          {jobs.map((job) => (
            <div
              key={job.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-5 sm:flex-row sm:items-center"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span
                    className={`rounded-md px-2 py-0.5 font-extrabold uppercase ${
                      job.status === "open"
                        ? "bg-emerald-50 text-emerald-700"
                        : job.status === "paused"
                          ? "bg-amber-50 text-amber-700"
                          : "bg-rose-50 text-rose-700"
                    }`}
                  >
                    {job.status}
                  </span>
                  <span className="font-semibold text-primary">{job.department}</span>
                  <span className="text-muted-foreground">
                    · {job.location} ({job.workMode})
                  </span>
                </div>
                <h3 className="mt-1.5 text-base font-extrabold text-foreground">{job.title}</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {job.experienceLevel}
                  {job.salaryRange ? ` · ${job.salaryRange}` : ""}
                  {job.deadline ? ` · Deadline: ${job.deadline}` : ""}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleToggleJobStatus(job)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-3 text-xs font-bold hover:border-primary/50"
                >
                  {job.status === "open" ? (
                    <>
                      <Pause className="size-3.5" /> Pause
                    </>
                  ) : (
                    <>
                      <Play className="size-3.5" /> Reopen
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => openEditJob(job)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-border px-3 text-xs font-bold hover:border-primary/50"
                >
                  <Pencil className="size-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteJob(job)}
                  className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-200 px-3 text-xs font-bold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="size-3.5" /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Job Create/Edit Modal */}
      {jobModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setJobModalOpen(false)}
        >
          <form
            onSubmit={handleSaveJob}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-lg font-black">
                {editingJobId ? "Edit Job Opening" : "Post New Job Opening"}
              </h2>
              <button type="button" onClick={() => setJobModalOpen(false)}>
                <X className="size-4" />
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-bold">Job Title *</label>
                <input
                  required
                  value={jobDraft.title}
                  onChange={(e) => setJobDraft((d) => ({ ...d, title: e.target.value }))}
                  placeholder="e.g. Senior React & Node.js Engineer"
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Department *</label>
                <input
                  required
                  value={jobDraft.department}
                  onChange={(e) => setJobDraft((d) => ({ ...d, department: e.target.value }))}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Location *</label>
                <input
                  required
                  value={jobDraft.location}
                  onChange={(e) => setJobDraft((d) => ({ ...d, location: e.target.value }))}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Work Mode</label>
                <select
                  value={jobDraft.workMode}
                  onChange={(e) =>
                    setJobDraft((d) => ({ ...d, workMode: e.target.value as JobWorkMode }))
                  }
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                >
                  <option value="onsite">On-site</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="remote">Remote</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Employment Type</label>
                <select
                  value={jobDraft.employmentType}
                  onChange={(e) =>
                    setJobDraft((d) => ({
                      ...d,
                      employmentType: e.target.value as JobEmploymentType,
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                >
                  <option value="full-time">Full-time</option>
                  <option value="part-time">Part-time</option>
                  <option value="contract">Contract</option>
                  <option value="internship">Internship</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Experience Level *</label>
                <input
                  required
                  value={jobDraft.experienceLevel}
                  onChange={(e) =>
                    setJobDraft((d) => ({ ...d, experienceLevel: e.target.value }))
                  }
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Salary Range</label>
                <input
                  value={jobDraft.salaryRange}
                  onChange={(e) => setJobDraft((d) => ({ ...d, salaryRange: e.target.value }))}
                  placeholder="e.g. PKR 150,000 – 280,000 / mo"
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Currency</label>
                <select
                  value={jobDraft.currency}
                  onChange={(e) =>
                    setJobDraft((d) => ({
                      ...d,
                      currency: e.target.value as "PKR" | "USD" | "GBP",
                    }))
                  }
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                >
                  <option value="PKR">PKR</option>
                  <option value="USD">USD</option>
                  <option value="GBP">GBP</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Status</label>
                <select
                  value={jobDraft.status}
                  onChange={(e) =>
                    setJobDraft((d) => ({ ...d, status: e.target.value as JobStatus }))
                  }
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                >
                  <option value="open">Open</option>
                  <option value="paused">Paused</option>
                  <option value="closed">Closed</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Deadline (Optional)</label>
                <input
                  type="date"
                  value={jobDraft.deadline}
                  onChange={(e) => setJobDraft((d) => ({ ...d, deadline: e.target.value }))}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold">Role Summary *</label>
              <textarea
                required
                rows={3}
                value={jobDraft.summary}
                onChange={(e) => setJobDraft((d) => ({ ...d, summary: e.target.value }))}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-bold">
                  Responsibilities (one per line)
                </label>
                <textarea
                  rows={4}
                  value={jobDraft.responsibilitiesText}
                  onChange={(e) =>
                    setJobDraft((d) => ({ ...d, responsibilitiesText: e.target.value }))
                  }
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">
                  Requirements (one per line)
                </label>
                <textarea
                  rows={4}
                  value={jobDraft.requirementsText}
                  onChange={(e) =>
                    setJobDraft((d) => ({ ...d, requirementsText: e.target.value }))
                  }
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">Benefits (one per line)</label>
                <textarea
                  rows={3}
                  value={jobDraft.benefitsText}
                  onChange={(e) => setJobDraft((d) => ({ ...d, benefitsText: e.target.value }))}
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold">
                  Screening Questions (one per line)
                </label>
                <textarea
                  rows={3}
                  value={jobDraft.screeningQuestionsText}
                  onChange={(e) =>
                    setJobDraft((d) => ({ ...d, screeningQuestionsText: e.target.value }))
                  }
                  className="w-full rounded-lg border border-border bg-background px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-border pt-4">
              <button
                type="button"
                onClick={() => setJobModalOpen(false)}
                className="h-9 rounded-lg border border-border px-4 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingJob}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-5 text-xs font-extrabold text-primary-foreground"
              >
                {savingJob && <Loader2 className="size-3.5 animate-spin" />}
                {editingJobId ? "Save Changes" : "Publish Job"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Candidate Review Modal */}
      {selectedApp && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          onClick={() => setSelectedApp(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-2xl space-y-5"
          >
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <p className="font-mono text-xs font-bold text-primary">
                  {selectedApp.referenceCode}
                </p>
                <h2 className="mt-0.5 text-xl font-black">{selectedApp.fullName}</h2>
                <p className="text-xs text-muted-foreground">
                  Applied for <strong>{selectedApp.jobTitle}</strong> · {selectedApp.city}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedApp(null)}>
                <X className="size-4" />
              </button>
            </div>

            <div className="grid gap-3 rounded-xl border border-border bg-muted/20 p-4 text-xs sm:grid-cols-2">
              <p><strong>Email:</strong> {selectedApp.email}</p>
              <p><strong>Phone / WhatsApp:</strong> {selectedApp.phone}</p>
              <p><strong>Current Role:</strong> {selectedApp.currentRole || "—"}</p>
              <p><strong>Experience:</strong> {selectedApp.yearsExperience}</p>
              <p><strong>Expected Salary:</strong> {selectedApp.expectedSalary || "—"}</p>
              <p><strong>Notice Period:</strong> {selectedApp.noticePeriod || "—"}</p>
              {selectedApp.linkedinUrl && (
                <p>
                  <strong>LinkedIn:</strong>{" "}
                  <a href={selectedApp.linkedinUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                    Open Profile ↗
                  </a>
                </p>
              )}
              {selectedApp.portfolioUrl && (
                <p>
                  <strong>Portfolio:</strong>{" "}
                  <a href={selectedApp.portfolioUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                    Open Link ↗
                  </a>
                </p>
              )}
            </div>

            <button
              type="button"
              disabled={downloadingCv}
              onClick={() => handleDownloadCv(selectedApp)}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-primary/40 bg-primary/5 px-4 text-xs font-extrabold text-primary hover:bg-primary/10"
            >
              {downloadingCv ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Download className="size-4" />
              )}
              Download CV: {selectedApp.cv.fileName} ({formatBytes(selectedApp.cv.sizeBytes)})
            </button>

            {selectedApp.screeningAnswers.length > 0 && (
              <div className="space-y-2.5">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                  Screening Answers
                </h3>
                {selectedApp.screeningAnswers.map((qa, i) => (
                  <div key={i} className="rounded-xl border border-border bg-background p-3 text-xs">
                    <p className="font-bold text-foreground">{qa.question}</p>
                    <p className="mt-1 whitespace-pre-wrap text-muted-foreground">
                      {qa.answer || "No answer provided."}
                    </p>
                  </div>
                ))}
              </div>
            )}

            {selectedApp.coverLetter && (
              <div className="rounded-xl border border-border bg-background p-3 text-xs">
                <p className="font-bold uppercase tracking-wider text-muted-foreground">
                  Cover Note
                </p>
                <p className="mt-1 whitespace-pre-wrap text-foreground/90">
                  {selectedApp.coverLetter}
                </p>
              </div>
            )}

            {/* Pipeline controls */}
            <div className="space-y-4 rounded-xl border border-border bg-muted/20 p-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold">Pipeline Stage</label>
                  <select
                    value={appStage}
                    onChange={(e) => setAppStage(e.target.value as ApplicationStage)}
                    className="h-9 w-full rounded-lg border border-border bg-card px-3 text-sm font-semibold"
                  >
                    {APPLICATION_STAGES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold">Candidate Rating</label>
                  <div className="flex h-9 items-center gap-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setAppRating(n === appRating ? 0 : n)}
                        className="p-0.5"
                      >
                        <Star
                          className={`size-5 ${
                            n <= appRating
                              ? "fill-amber-400 text-amber-400"
                              : "text-muted-foreground/30"
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">Internal Hiring Notes</label>
                <textarea
                  rows={2}
                  value={appNotes}
                  onChange={(e) => setAppNotes(e.target.value)}
                  placeholder="Interview feedback, strengths, salary thoughts..."
                  className="w-full rounded-lg border border-border bg-card px-3 py-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold">
                  Optional Custom Email Message (sent when clicking &ldquo;Save &amp; Email&rdquo;)
                </label>
                <textarea
                  rows={2}
                  value={customEmailNote}
                  onChange={(e) => setCustomEmailNote(e.target.value)}
                  placeholder="Leave blank to use our polished default email for the selected stage..."
                  className="w-full rounded-lg border border-border bg-card px-3 py-2 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleDeleteApplication(selectedApp)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-rose-200 px-3 text-xs font-bold text-rose-600 hover:bg-rose-50"
                >
                  <Trash2 className="size-3.5" /> Delete
                </button>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={savingApp}
                    onClick={() => handleSaveApplication(false)}
                    className="h-9 rounded-lg border border-border bg-card px-4 text-xs font-bold"
                  >
                    Save Only
                  </button>
                  <button
                    type="button"
                    disabled={savingApp}
                    onClick={() => handleSaveApplication(true)}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-extrabold text-primary-foreground"
                  >
                    {savingApp ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : (
                      <Mail className="size-3.5" />
                    )}
                    Save Stage &amp; Email Candidate
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
