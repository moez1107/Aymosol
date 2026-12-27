import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  buildAdminNewApplicationEmail,
  buildApplicantConfirmationEmail,
  MAX_CV_BYTES,
  validateCvFile,
} from "@/lib/careers-helpers";
import { createJobApplication, loadOpenJobs } from "@/lib/careers.server";
import { sendUnifiedEmail } from "@/lib/integrations.server";
import { sendPushToRole } from "@/lib/web-push.server";

const ScreeningAnswerSchema = z.object({
  question: z.string().trim().max(300),
  answer: z.string().trim().max(2000),
});

const ApplicationFieldsSchema = z.object({
  jobId: z.string().trim().min(2).max(100),
  fullName: z.string().trim().min(2, "Please enter your full name.").max(120),
  email: z.string().trim().email("Please enter a valid email address.").max(180),
  phone: z.string().trim().min(7, "Please enter a valid phone / WhatsApp number.").max(40),
  city: z.string().trim().min(2, "Please enter your city.").max(80),
  currentRole: z.string().trim().max(120).optional().default(""),
  yearsExperience: z.string().trim().min(1, "Please select your experience level.").max(40),
  expectedSalary: z.string().trim().max(80).optional().default(""),
  noticePeriod: z.string().trim().max(60).optional().default(""),
  linkedinUrl: z.string().trim().max(300).optional().default(""),
  portfolioUrl: z.string().trim().max(300).optional().default(""),
  coverLetter: z.string().trim().max(4000).optional().default(""),
  screeningAnswers: z.array(ScreeningAnswerSchema).max(12).optional().default([]),
});

const JsonSubmissionSchema = ApplicationFieldsSchema.extend({
  cvFileName: z.string().trim().min(3).max(200),
  cvMimeType: z.string().trim().max(120).optional().default(""),
  cvSizeBytes: z.coerce.number().int().positive(),
  cvBase64: z.string().trim().min(16),
});

function sanitizeHttpUrl(raw: string): string {
  const val = raw.trim();
  if (!val) return "";
  try {
    const u = new URL(val.startsWith("http") ? val : `https://${val}`);
    if (u.protocol === "https:" || u.protocol === "http:") return u.toString();
    return "";
  } catch {
    return "";
  }
}

export const Route = createFileRoute("/api/careers/")({
  server: {
    handlers: {
      GET: async () => {
        const jobs = await loadOpenJobs();
        return Response.json(
          { ok: true, jobs },
          { headers: { "cache-control": "no-store" } },
        );
      },

      POST: async ({ request }) => {
        const contentType = (request.headers.get("content-type") || "").toLowerCase();

        let fields: z.infer<typeof ApplicationFieldsSchema>;
        let cvFileName = "";
        let cvMimeType = "";
        let cvSizeBytes = 0;
        let cvBase64 = "";

        if (contentType.includes("multipart/form-data")) {
          let form: FormData;
          try {
            form = await request.formData();
          } catch {
            return Response.json({ ok: false, error: "Invalid form submission." }, { status: 400 });
          }

          let screeningAnswers: Array<{ question: string; answer: string }> = [];
          const rawAnswers = form.get("screeningAnswers");
          if (typeof rawAnswers === "string" && rawAnswers.trim()) {
            try {
              const decoded = JSON.parse(rawAnswers);
              if (Array.isArray(decoded)) screeningAnswers = decoded;
            } catch {
              screeningAnswers = [];
            }
          }

          const parsed = ApplicationFieldsSchema.safeParse({
            jobId: String(form.get("jobId") ?? ""),
            fullName: String(form.get("fullName") ?? ""),
            email: String(form.get("email") ?? ""),
            phone: String(form.get("phone") ?? ""),
            city: String(form.get("city") ?? ""),
            currentRole: String(form.get("currentRole") ?? ""),
            yearsExperience: String(form.get("yearsExperience") ?? ""),
            expectedSalary: String(form.get("expectedSalary") ?? ""),
            noticePeriod: String(form.get("noticePeriod") ?? ""),
            linkedinUrl: String(form.get("linkedinUrl") ?? ""),
            portfolioUrl: String(form.get("portfolioUrl") ?? ""),
            coverLetter: String(form.get("coverLetter") ?? ""),
            screeningAnswers,
          });
          if (!parsed.success) {
            return Response.json(
              { ok: false, error: parsed.error.issues[0]?.message || "Please check all required fields." },
              { status: 400 },
            );
          }
          fields = parsed.data;

          const file = form.get("cv");
          if (!file || typeof file === "string") {
            return Response.json({ ok: false, error: "Please attach your CV (PDF, DOC, or DOCX)." }, { status: 400 });
          }
          cvFileName = file.name || "resume.pdf";
          cvMimeType = file.type || "";
          cvSizeBytes = file.size;

          const check = validateCvFile({
            fileName: cvFileName,
            mimeType: cvMimeType,
            sizeBytes: cvSizeBytes,
          });
          if (!check.ok) {
            return Response.json({ ok: false, error: check.error }, { status: 400 });
          }

          const buf = Buffer.from(await file.arrayBuffer());
          if (buf.byteLength > MAX_CV_BYTES) {
            return Response.json({ ok: false, error: "CV file must be 5 MB or smaller." }, { status: 400 });
          }
          cvBase64 = buf.toString("base64");
        } else {
          let raw: unknown;
          try {
            raw = await request.json();
          } catch {
            return Response.json({ ok: false, error: "Invalid request payload." }, { status: 400 });
          }
          const parsed = JsonSubmissionSchema.safeParse(raw);
          if (!parsed.success) {
            return Response.json(
              { ok: false, error: parsed.error.issues[0]?.message || "Please check all required fields." },
              { status: 400 },
            );
          }
          fields = parsed.data;
          cvFileName = parsed.data.cvFileName;
          cvMimeType = parsed.data.cvMimeType;
          cvSizeBytes = parsed.data.cvSizeBytes;

          const check = validateCvFile({
            fileName: cvFileName,
            mimeType: cvMimeType,
            sizeBytes: cvSizeBytes,
          });
          if (!check.ok) {
            return Response.json({ ok: false, error: check.error }, { status: 400 });
          }

          const cleanB64 = parsed.data.cvBase64.includes(",")
            ? parsed.data.cvBase64.split(",").pop() || ""
            : parsed.data.cvBase64;
          const approxBytes = Math.floor((cleanB64.length * 3) / 4);
          if (approxBytes > MAX_CV_BYTES || approxBytes <= 0) {
            return Response.json({ ok: false, error: "CV file must be 5 MB or smaller." }, { status: 400 });
          }
          cvBase64 = cleanB64;
        }

        const openJobs = await loadOpenJobs();
        const job = openJobs.find((j) => j.id === fields.jobId);
        if (!job) {
          return Response.json(
            { ok: false, error: "This position is no longer accepting applications." },
            { status: 404 },
          );
        }

        const safeFileName = cvFileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "cv.pdf";

        const saved = await createJobApplication({
          jobId: job.id,
          jobTitle: job.title,
          fullName: fields.fullName,
          email: fields.email.toLowerCase(),
          phone: fields.phone,
          city: fields.city,
          currentRole: fields.currentRole,
          yearsExperience: fields.yearsExperience,
          expectedSalary: fields.expectedSalary,
          noticePeriod: fields.noticePeriod,
          linkedinUrl: sanitizeHttpUrl(fields.linkedinUrl),
          portfolioUrl: sanitizeHttpUrl(fields.portfolioUrl),
          coverLetter: fields.coverLetter,
          screeningAnswers: fields.screeningAnswers,
          cv: {
            fileName: safeFileName,
            mimeType: cvMimeType || "application/pdf",
            sizeBytes: cvSizeBytes,
            dataBase64: cvBase64,
          },
        });

        if (!saved.ok) {
          return Response.json(
            { ok: false, error: saved.error || "Could not submit your application. Please try again." },
            { status: 500 },
          );
        }

        const app = saved.application;
        const url = new URL(request.url);
        const proto = request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
        const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host;
        const adminUrl = `${proto}://${host}/admin/careers`;

        const confirmEmail = buildApplicantConfirmationEmail({
          candidateName: app.fullName,
          jobTitle: app.jobTitle,
          referenceCode: app.referenceCode,
          cvFileName: app.cv.fileName,
        });

        const adminEmailMsg = buildAdminNewApplicationEmail({
          candidateName: app.fullName,
          candidateEmail: app.email,
          candidatePhone: app.phone,
          jobTitle: app.jobTitle,
          referenceCode: app.referenceCode,
          yearsExperience: app.yearsExperience,
          expectedSalary: app.expectedSalary,
          cvFileName: app.cv.fileName,
          adminUrl,
        });

        const adminRecipient =
          process.env["ADMIN_ALERT_EMAIL"]?.trim() || "aymo.digital2801@gmail.com";

        const [candidateMailRes] = await Promise.allSettled([
          sendUnifiedEmail({
            to: app.email,
            subject: confirmEmail.subject,
            text: confirmEmail.text,
            html: confirmEmail.html,
            eventType: "careers_candidate_confirmation",
          }),
          sendUnifiedEmail({
            to: adminRecipient,
            replyTo: app.email,
            subject: adminEmailMsg.subject,
            text: adminEmailMsg.text,
            html: adminEmailMsg.html,
            eventType: "careers_admin_alert",
          }),
          sendPushToRole({
            roles: ["admin"],
            kind: "new_lead",
            title: `New Applicant: ${app.fullName}`,
            body: `${app.jobTitle} · ${app.yearsExperience} exp (${app.referenceCode})`,
            url: "/admin/careers",
            tag: `job-app-${app.id}`,
          }),
        ]);

        const emailSent =
          candidateMailRes.status === "fulfilled" && candidateMailRes.value.ok;

        return Response.json(
          {
            ok: true,
            referenceCode: app.referenceCode,
            jobTitle: app.jobTitle,
            emailSent,
          },
          { status: 201, headers: { "cache-control": "no-store" } },
        );
      },
    },
  },
});
