import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authorizeAdminBearer } from "@/lib/backup.server";
import { buildCandidateStageEmail } from "@/lib/careers-helpers";
import {
  deleteApplication,
  deleteJobOpening,
  loadAllApplications,
  loadAllJobs,
  setJobStatus,
  updateApplication,
  upsertJobOpening,
} from "@/lib/careers.server";
import { sendUnifiedEmail } from "@/lib/integrations.server";

const JobSchema = z.object({
  id: z.string().trim().max(80).optional(),
  title: z.string().trim().min(3).max(140),
  department: z.string().trim().min(2).max(80),
  location: z.string().trim().min(2).max(100),
  workMode: z.enum(["onsite", "hybrid", "remote"]),
  employmentType: z.enum(["full-time", "part-time", "contract", "internship"]),
  experienceLevel: z.string().trim().min(1).max(60),
  salaryRange: z.string().trim().max(100).default(""),
  currency: z.enum(["PKR", "USD", "GBP"]).default("PKR"),
  deadline: z.string().trim().max(20).default(""),
  status: z.enum(["open", "paused", "closed"]).default("open"),
  summary: z.string().trim().min(10).max(1000),
  responsibilities: z.array(z.string().trim().max(400)).max(20).default([]),
  requirements: z.array(z.string().trim().max(400)).max(20).default([]),
  benefits: z.array(z.string().trim().max(300)).max(15).default([]),
  screeningQuestions: z.array(z.string().trim().max(300)).max(10).default([]),
});

const AdminCareersActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save_job"),
    job: JobSchema,
  }),
  z.object({
    action: z.literal("set_job_status"),
    id: z.string().min(2).max(80),
    status: z.enum(["open", "paused", "closed"]),
  }),
  z.object({
    action: z.literal("delete_job"),
    id: z.string().min(2).max(80),
  }),
  z.object({
    action: z.literal("update_application"),
    id: z.string().min(2).max(80),
    stage: z
      .enum(["new", "screening", "interview", "shortlisted", "offer", "hired", "rejected"])
      .optional(),
    rating: z.coerce.number().min(0).max(5).optional(),
    internalNotes: z.string().max(2000).optional(),
    sendEmail: z.boolean().optional(),
    customMessage: z.string().max(1500).optional(),
  }),
  z.object({
    action: z.literal("download_cv"),
    id: z.string().min(2).max(80),
  }),
  z.object({
    action: z.literal("delete_application"),
    id: z.string().min(2).max(80),
  }),
]);

export const Route = createFileRoute("/api/admin/careers")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }
        const [jobs, applications] = await Promise.all([
          loadAllJobs(),
          loadAllApplications(false),
        ]);
        return Response.json(
          { ok: true, jobs, applications },
          { headers: { "cache-control": "no-store" } },
        );
      },

      POST: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
        }

        const parsed = AdminCareersActionSchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: parsed.error.issues[0]?.message || "Invalid request." },
            { status: 400 },
          );
        }

        const d = parsed.data;
        if (d.action === "save_job") {
          const { id, ...rest } = d.job;
          const res = await upsertJobOpening(
            { ...rest, ...(id ? { id } : {}) },
            auth.userId,
          );
          return Response.json(res, { status: res.ok ? 200 : 500 });
        }

        if (d.action === "set_job_status") {
          const res = await setJobStatus(d.id, d.status, auth.userId);
          return Response.json(res, { status: res.ok ? 200 : 404 });
        }

        if (d.action === "delete_job") {
          const res = await deleteJobOpening(d.id, auth.userId);
          return Response.json(res, { status: res.ok ? 200 : 500 });
        }

        if (d.action === "download_cv") {
          const apps = await loadAllApplications(true);
          const found = apps.find((a) => a.id === d.id);
          if (!found || !found.cv.dataBase64) {
            return Response.json({ ok: false, error: "CV file not found." }, { status: 404 });
          }
          return Response.json(
            {
              ok: true,
              fileName: found.cv.fileName,
              mimeType: found.cv.mimeType || "application/pdf",
              dataBase64: found.cv.dataBase64,
            },
            { headers: { "cache-control": "no-store" } },
          );
        }

        if (d.action === "delete_application") {
          const res = await deleteApplication(d.id, auth.userId);
          return Response.json(res, { status: res.ok ? 200 : 500 });
        }

        const res = await updateApplication(
          {
            id: d.id,
            ...(d.stage !== undefined ? { stage: d.stage } : {}),
            ...(d.rating !== undefined ? { rating: d.rating } : {}),
            ...(d.internalNotes !== undefined ? { internalNotes: d.internalNotes } : {}),
          },
          auth.userId,
        );
        if (!res.ok) {
          return Response.json(res, { status: 404 });
        }

        let emailSent = false;
        if (d.sendEmail && res.application) {
          const app = res.application;
          const stageEmail = buildCandidateStageEmail({
            candidateName: app.fullName,
            jobTitle: app.jobTitle,
            referenceCode: app.referenceCode,
            stage: app.stage,
            ...(d.customMessage ? { customMessage: d.customMessage } : {}),
          });
          const mailRes = await sendUnifiedEmail({
            to: app.email,
            subject: stageEmail.subject,
            text: stageEmail.text,
            html: stageEmail.html,
            eventType: "careers_stage_update",
          });
          emailSent = mailRes.ok;
        }

        return Response.json({
          ok: true,
          emailSent,
          application: {
            ...res.application,
            cv: {
              fileName: res.application.cv.fileName,
              mimeType: res.application.cv.mimeType,
              sizeBytes: res.application.cv.sizeBytes,
            },
          },
        });
      },
    },
  },
});
