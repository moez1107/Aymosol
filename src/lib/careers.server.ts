import crypto from "node:crypto";
import { decryptSecret, encryptSecret } from "./backup-crypto.server.ts";
import { getSecuritySecret } from "./admin-security-crypto.server.ts";
import {
  DEFAULT_JOB_OPENINGS,
  slugifyJobTitle,
  type ApplicationStage,
  type JobApplication,
  type JobOpening,
  type JobStatus,
} from "./careers-helpers.ts";
import {
  getSupabaseServerConfigIssue,
  isSupabaseServerReady,
} from "../integrations/supabase/server-env.ts";

const JOBS_VAULT_KEY = "CAREERS_JOBS_JSON";
const APPS_VAULT_KEY = "CAREERS_APPLICATIONS_JSON";

// Safe runtime fallback so dev/preview without DB credentials still works end-to-end
let memJobs: JobOpening[] | null = null;
let memApps: JobApplication[] = [];

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getAdminDb(): Promise<any | null> {
  if (!isSupabaseServerReady() || getSupabaseServerConfigIssue()) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
  return supabaseAdmin;
}

async function readVault<T>(key: string, fallback: T): Promise<T | null> {
  const db = await getAdminDb();
  if (!db) return null;
  try {
    const { data, error } = await db
      .from("integration_credentials")
      .select("secret_enc, enabled")
      .eq("key", key)
      .maybeSingle();
    if (error || !data?.enabled || !data.secret_enc) return fallback;
    const raw = decryptSecret(String(data.secret_enc), getSecuritySecret()).toString("utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeVault(params: {
  key: string;
  label: string;
  value: unknown;
  hint: string;
  userId?: string | null;
}): Promise<boolean> {
  const db = await getAdminDb();
  if (!db) return true;
  try {
    const secretEnc = encryptSecret(JSON.stringify(params.value), getSecuritySecret());
    const { error } = await db.from("integration_credentials").upsert({
      key: params.key,
      category: "automation",
      label: params.label,
      secret_enc: secretEnc,
      masked_hint: params.hint,
      is_secret: true,
      enabled: true,
      updated_by: params.userId ?? null,
      updated_at: new Date().toISOString(),
    });
    return !error;
  } catch {
    return false;
  }
}

export async function loadAllJobs(): Promise<JobOpening[]> {
  const stored = await readVault<JobOpening[]>(JOBS_VAULT_KEY, []);
  if (stored === null) {
    if (!memJobs) memJobs = DEFAULT_JOB_OPENINGS.map((j) => ({ ...j }));
    return memJobs;
  }
  if (!Array.isArray(stored) || stored.length === 0) {
    if (memJobs) return memJobs;
    return DEFAULT_JOB_OPENINGS.map((j) => ({ ...j }));
  }
  return stored;
}

export async function loadOpenJobs(): Promise<JobOpening[]> {
  const jobs = await loadAllJobs();
  return jobs.filter((j) => j.status === "open");
}

async function saveJobsList(jobs: JobOpening[], userId?: string | null): Promise<boolean> {
  memJobs = jobs;
  return writeVault({
    key: JOBS_VAULT_KEY,
    label: "Careers Job Openings",
    value: jobs,
    hint: `${jobs.filter((j) => j.status === "open").length} open / ${jobs.length} total`,
    userId: userId ?? null,
  });
}

export async function upsertJobOpening(
  input: Omit<JobOpening, "id" | "slug" | "createdAt" | "updatedAt"> & { id?: string },
  userId: string,
): Promise<{ ok: boolean; job: JobOpening; error?: string }> {
  const list = [...(await loadAllJobs())];
  const now = new Date().toISOString();
  const id = input.id?.trim() || `job-${crypto.randomBytes(5).toString("hex")}`;
  const existingIdx = list.findIndex((j) => j.id === id);

  const job: JobOpening = {
    id,
    slug: slugifyJobTitle(input.title),
    title: input.title.trim(),
    department: input.department.trim(),
    location: input.location.trim(),
    workMode: input.workMode,
    employmentType: input.employmentType,
    experienceLevel: input.experienceLevel.trim(),
    salaryRange: input.salaryRange.trim(),
    currency: input.currency,
    deadline: input.deadline.trim(),
    status: input.status,
    summary: input.summary.trim(),
    responsibilities: input.responsibilities.filter(Boolean),
    requirements: input.requirements.filter(Boolean),
    benefits: input.benefits.filter(Boolean),
    screeningQuestions: input.screeningQuestions.filter(Boolean),
    createdAt: existingIdx >= 0 ? list[existingIdx]!.createdAt : now,
    updatedAt: now,
  };

  if (existingIdx >= 0) {
    list[existingIdx] = job;
  } else {
    list.unshift(job);
  }

  const ok = await saveJobsList(list, userId);
  return ok ? { ok: true, job } : { ok: false, job, error: "Could not save job opening." };
}

export async function setJobStatus(id: string, status: JobStatus, userId: string) {
  const list = [...(await loadAllJobs())];
  const found = list.find((j) => j.id === id);
  if (!found) return { ok: false as const, error: "Job not found." };
  found.status = status;
  found.updatedAt = new Date().toISOString();
  const ok = await saveJobsList(list, userId);
  return ok ? { ok: true as const, job: found } : { ok: false as const, error: "Could not update job." };
}

export async function deleteJobOpening(id: string, userId: string) {
  const list = await loadAllJobs();
  const next = list.filter((j) => j.id !== id);
  const ok = await saveJobsList(next, userId);
  return ok ? { ok: true as const } : { ok: false as const, error: "Could not delete job." };
}

/* ─────────────────────────────────────────────────────────────
 * Applications & CV Storage
 * ───────────────────────────────────────────────────────────── */

export async function loadAllApplications(includeCvData = false): Promise<JobApplication[]> {
  const stored = await readVault<JobApplication[]>(APPS_VAULT_KEY, []);
  const list = stored === null ? memApps : Array.isArray(stored) && stored.length > 0 ? stored : memApps;
  if (includeCvData) return list;
  return list.map((app) => ({
    ...app,
    cv: {
      fileName: app.cv.fileName,
      mimeType: app.cv.mimeType,
      sizeBytes: app.cv.sizeBytes,
    },
  }));
}

async function saveApplicationsList(apps: JobApplication[], userId?: string | null): Promise<boolean> {
  // Keep vault payload bounded to avoid exceeding single-row limits
  const capped = apps.slice(0, 80);
  memApps = capped;
  return writeVault({
    key: APPS_VAULT_KEY,
    label: "Careers Job Applications & CVs",
    value: capped,
    hint: `${capped.length} candidate applications`,
    userId: userId ?? null,
  });
}

export async function createJobApplication(
  params: Omit<JobApplication, "id" | "referenceCode" | "stage" | "rating" | "internalNotes" | "createdAt" | "updatedAt">,
): Promise<{ ok: boolean; application: JobApplication; error?: string }> {
  const list = [...(await loadAllApplications(true))];
  const now = new Date().toISOString();
  const refSuffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  const application: JobApplication = {
    ...params,
    id: `app-${crypto.randomBytes(6).toString("hex")}`,
    referenceCode: `AYM-JOB-${refSuffix}`,
    stage: "new",
    rating: 0,
    internalNotes: "",
    createdAt: now,
    updatedAt: now,
  };
  list.unshift(application);
  const ok = await saveApplicationsList(list);
  return ok
    ? { ok: true, application }
    : { ok: false, application, error: "Could not save application." };
}

export async function updateApplication(
  params: {
    id: string;
    stage?: ApplicationStage;
    rating?: number;
    internalNotes?: string;
  },
  userId: string,
) {
  const list = [...(await loadAllApplications(true))];
  const target = list.find((a) => a.id === params.id);
  if (!target) return { ok: false as const, error: "Application not found." };
  if (params.stage) target.stage = params.stage;
  if (typeof params.rating === "number") {
    target.rating = Math.max(0, Math.min(5, Math.round(params.rating)));
  }
  if (typeof params.internalNotes === "string") {
    target.internalNotes = params.internalNotes.slice(0, 2000);
  }
  target.updatedAt = new Date().toISOString();
  const ok = await saveApplicationsList(list, userId);
  return ok ? { ok: true as const, application: target } : { ok: false as const, error: "Could not update application." };
}

export async function deleteApplication(id: string, userId: string) {
  const list = await loadAllApplications(true);
  const next = list.filter((a) => a.id !== id);
  const ok = await saveApplicationsList(next, userId);
  return ok ? { ok: true as const } : { ok: false as const, error: "Could not delete application." };
}
