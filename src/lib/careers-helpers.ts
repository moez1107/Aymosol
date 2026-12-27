export type JobEmploymentType = "full-time" | "part-time" | "contract" | "internship";
export type JobWorkMode = "onsite" | "hybrid" | "remote";
export type JobStatus = "open" | "paused" | "closed";

export type ApplicationStage =
  | "new"
  | "screening"
  | "interview"
  | "shortlisted"
  | "offer"
  | "hired"
  | "rejected";

export interface JobOpening {
  id: string;
  slug: string;
  title: string;
  department: string;
  location: string;
  workMode: JobWorkMode;
  employmentType: JobEmploymentType;
  experienceLevel: string;
  salaryRange: string;
  currency: "PKR" | "USD" | "GBP";
  deadline: string; // YYYY-MM-DD or empty
  status: JobStatus;
  summary: string;
  responsibilities: string[];
  requirements: string[];
  benefits: string[];
  screeningQuestions: string[];
  createdAt: string;
  updatedAt: string;
}

export interface StoredCvMeta {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataBase64?: string; // stored strictly in server vault, stripped from public responses
}

export interface JobApplication {
  id: string;
  referenceCode: string;
  jobId: string;
  jobTitle: string;
  fullName: string;
  email: string;
  phone: string;
  city: string;
  currentRole: string;
  yearsExperience: string;
  expectedSalary: string;
  noticePeriod: string;
  linkedinUrl: string;
  portfolioUrl: string;
  coverLetter: string;
  screeningAnswers: Array<{ question: string; answer: string }>;
  cv: StoredCvMeta;
  stage: ApplicationStage;
  rating: number; // 0-5
  internalNotes: string;
  createdAt: string;
  updatedAt: string;
}

export const APPLICATION_STAGES: Array<{ id: ApplicationStage; label: string; tone: string }> = [
  { id: "new", label: "New", tone: "bg-sky-50 text-sky-700 border-sky-200" },
  { id: "screening", label: "Screening", tone: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  { id: "interview", label: "Interview", tone: "bg-amber-50 text-amber-700 border-amber-200" },
  { id: "shortlisted", label: "Shortlisted", tone: "bg-purple-50 text-purple-700 border-purple-200" },
  { id: "offer", label: "Offer", tone: "bg-teal-50 text-teal-700 border-teal-200" },
  { id: "hired", label: "Hired", tone: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  { id: "rejected", label: "Rejected", tone: "bg-rose-50 text-rose-700 border-rose-200" },
];

export const ALLOWED_CV_EXTENSIONS = [".pdf", ".doc", ".docx"];
export const ALLOWED_CV_MIMES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/octet-stream", // fallback some browsers use with valid extension
]);
export const MAX_CV_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateCvFile(params: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}): { ok: true } | { ok: false; error: string } {
  const name = (params.fileName || "").trim().toLowerCase();
  const hasAllowedExt = ALLOWED_CV_EXTENSIONS.some((ext) => name.endsWith(ext));
  if (!hasAllowedExt) {
    return { ok: false, error: "Only PDF, DOC, or DOCX CV files are accepted." };
  }
  if (params.mimeType && !ALLOWED_CV_MIMES.has(params.mimeType.toLowerCase())) {
    return { ok: false, error: "Unsupported CV file type. Please upload a PDF or Word document." };
  }
  if (!Number.isFinite(params.sizeBytes) || params.sizeBytes <= 0) {
    return { ok: false, error: "CV file appears to be empty." };
  }
  if (params.sizeBytes > MAX_CV_BYTES) {
    return { ok: false, error: "CV file must be 5 MB or smaller." };
  }
  return { ok: true };
}

export function slugifyJobTitle(title: string): string {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 64) || "open-role"
  );
}

function escapeHtml(raw: unknown): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildApplicantConfirmationEmail(params: {
  candidateName: string;
  jobTitle: string;
  referenceCode: string;
  cvFileName: string;
}): { subject: string; text: string; html: string } {
  const subject = `Application Received: ${params.jobTitle} (${params.referenceCode}) — AYMO Digital`;
  const text = [
    `Hi ${params.candidateName},`,
    "",
    `Thank you for applying for the ${params.jobTitle} position at AYMO Digital.`,
    `Reference ID: ${params.referenceCode}`,
    `CV Attached: ${params.cvFileName}`,
    "",
    "Our hiring team reviews every application carefully. If your profile matches our requirements, we will reach out within 3–5 business days to schedule an intro call.",
    "",
    "Best regards,",
    "Hiring Team — AYMO Digital (Pakistan HQ)",
  ].join("\n");

  const html = `
  <div style="font-family:Inter,system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:28px 24px;background:#fafaf8;color:#24262b;border-radius:16px;border:1px solid #ecebe8;">
    <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#2d6e92;">AYMO Digital Careers</p>
    <h1 style="margin:0 0 10px;font-size:22px;">We received your application</h1>
    <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#555760;">Hi ${escapeHtml(params.candidateName)}, thank you for applying for <strong>${escapeHtml(params.jobTitle)}</strong>. Your profile and CV are safely with our hiring team.</p>
    <div style="background:#ffffff;border:1px solid #ecebe8;border-radius:12px;padding:16px 18px;font-size:13px;margin-bottom:20px;">
      <p style="margin:0 0 6px;"><strong>Reference ID:</strong> <span style="font-family:monospace;">${escapeHtml(params.referenceCode)}</span></p>
      <p style="margin:0 0 6px;"><strong>Role:</strong> ${escapeHtml(params.jobTitle)}</p>
      <p style="margin:0;"><strong>CV Received:</strong> ${escapeHtml(params.cvFileName)}</p>
    </div>
    <p style="margin:0;font-size:13px;line-height:1.6;color:#555760;">If shortlisted, our team will contact you within <strong>3–5 business days</strong> via email or WhatsApp. Please keep this reference ID handy for any follow-up.</p>
  </div>`;

  return { subject, text, html };
}

export function buildAdminNewApplicationEmail(params: {
  candidateName: string;
  candidateEmail: string;
  candidatePhone: string;
  jobTitle: string;
  referenceCode: string;
  yearsExperience: string;
  expectedSalary: string;
  cvFileName: string;
  adminUrl: string;
}): { subject: string; text: string; html: string } {
  const subject = `New Job Application: ${params.candidateName} — ${params.jobTitle}`;
  const text = [
    `New candidate applied for ${params.jobTitle}`,
    `Ref: ${params.referenceCode}`,
    `Name: ${params.candidateName}`,
    `Email: ${params.candidateEmail}`,
    `Phone: ${params.candidatePhone}`,
    `Experience: ${params.yearsExperience}`,
    `Expected Salary: ${params.expectedSalary || "Not specified"}`,
    `CV: ${params.cvFileName}`,
    `Review in ATS: ${params.adminUrl}`,
  ].join("\n");

  const html = `
  <div style="font-family:Inter,system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:24px;background:#fafaf8;color:#24262b;border-radius:16px;border:1px solid #ecebe8;">
    <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#638d79;">New Candidate · ${escapeHtml(params.referenceCode)}</p>
    <h1 style="margin:0 0 14px;font-size:20px;">${escapeHtml(params.candidateName)} applied for ${escapeHtml(params.jobTitle)}</h1>
    <div style="background:#ffffff;border:1px solid #ecebe8;border-radius:12px;padding:16px;font-size:13px;line-height:1.7;">
      <p style="margin:0;"><strong>Email:</strong> ${escapeHtml(params.candidateEmail)}</p>
      <p style="margin:0;"><strong>Phone / WhatsApp:</strong> ${escapeHtml(params.candidatePhone)}</p>
      <p style="margin:0;"><strong>Experience:</strong> ${escapeHtml(params.yearsExperience)}</p>
      <p style="margin:0;"><strong>Expected Salary:</strong> ${escapeHtml(params.expectedSalary || "Not specified")}</p>
      <p style="margin:0;"><strong>CV Attached:</strong> ${escapeHtml(params.cvFileName)}</p>
    </div>
    <div style="margin-top:20px;">
      <a href="${escapeHtml(params.adminUrl)}" style="display:inline-block;background:#24262b;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;padding:11px 20px;border-radius:10px;">Open Hiring Pipeline</a>
    </div>
  </div>`;

  return { subject, text, html };
}

export function buildCandidateStageEmail(params: {
  candidateName: string;
  jobTitle: string;
  referenceCode: string;
  stage: ApplicationStage;
  customMessage?: string;
}): { subject: string; text: string; html: string } {
  const stageMeta = APPLICATION_STAGES.find((s) => s.id === params.stage);
  const stageLabel = stageMeta?.label ?? params.stage;
  const subject = `Application Update (${stageLabel}): ${params.jobTitle} — AYMO Digital`;
  const defaultMsg =
    params.stage === "interview"
      ? "Congratulations! We would like to invite you to an interview conversation. Our team will share your exact time slot shortly."
      : params.stage === "shortlisted"
        ? "Great news — your profile has been shortlisted for final review by our department lead."
        : params.stage === "offer"
          ? "Congratulations! We are excited to move forward with an offer discussion for this position."
          : params.stage === "hired"
            ? "Welcome to AYMO Digital! Our onboarding team will send your Day-1 setup details shortly."
            : params.stage === "rejected"
              ? "Thank you sincerely for the time you invested in applying. After careful review, we will not be moving forward at this stage, though we will keep your profile on file for future openings."
              : `Your application status has been updated to: ${stageLabel}.`;
  const bodyNote = (params.customMessage || "").trim() || defaultMsg;

  const text = [
    `Hi ${params.candidateName},`,
    "",
    `Update on your application for ${params.jobTitle} (${params.referenceCode}):`,
    `Current Stage: ${stageLabel}`,
    "",
    bodyNote,
    "",
    "Best regards,",
    "Hiring Team — AYMO Digital",
  ].join("\n");

  const html = `
  <div style="font-family:Inter,system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:28px 24px;background:#fafaf8;color:#24262b;border-radius:16px;border:1px solid #ecebe8;">
    <p style="margin:0 0 6px;font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#2d6e92;">Application Status · ${escapeHtml(stageLabel)}</p>
    <h1 style="margin:0 0 10px;font-size:20px;">${escapeHtml(params.jobTitle)}</h1>
    <p style="margin:0 0 14px;font-size:14px;color:#555760;">Hi ${escapeHtml(params.candidateName)},</p>
    <p style="margin:0 0 18px;font-size:14px;line-height:1.65;color:#24262b;">${escapeHtml(bodyNote)}</p>
    <p style="margin:0;font-size:12px;color:#85858d;">Reference ID: <span style="font-family:monospace;">${escapeHtml(params.referenceCode)}</span></p>
  </div>`;

  return { subject, text, html };
}

export const DEFAULT_JOB_OPENINGS: JobOpening[] = [
  {
    id: "job-senior-fullstack",
    slug: "senior-full-stack-engineer-react-typescript",
    title: "Senior Full-Stack Engineer (React & TypeScript)",
    department: "Engineering",
    location: "Islamabad / Rawalpindi, PK",
    workMode: "hybrid",
    employmentType: "full-time",
    experienceLevel: "3–6 years",
    salaryRange: "PKR 220,000 – 420,000 / mo",
    currency: "PKR",
    deadline: "",
    status: "open",
    summary:
      "Own high-speed web platforms, restaurant operating systems (POS/KDS/QR), and custom client portals serving Pakistan, UK, and US brands.",
    responsibilities: [
      "Architect clean React, TypeScript, and PostgreSQL/Supabase production modules.",
      "Ship performance-first UIs with 90+ mobile Core Web Vitals.",
      "Collaborate directly with founders on milestone specs and Friday sprint demos.",
    ],
    requirements: [
      "Strong hands-on experience with React, TypeScript, Tailwind CSS, and REST/SSR APIs.",
      "Comfort owning features end-to-end from schema design to live QA.",
      "Clear written English for UK/US client portal updates.",
    ],
    benefits: [
      "Performance bonuses tied to shipped milestones",
      "Direct mentorship from leadership with zero bureaucracy",
      "Flexible hybrid schedule & paid learning budget",
    ],
    screeningQuestions: [
      "Share a live production app or system you built end-to-end and what your exact role was.",
      "What is your earliest joining date?",
    ],
    createdAt: "2026-12-26T00:00:00.000Z",
    updatedAt: "2026-12-26T00:00:00.000Z",
  },
  {
    id: "job-performance-marketer",
    slug: "performance-marketing-specialist-meta-google-ads",
    title: "Performance Marketing Specialist (Meta & Google Ads)",
    department: "Growth & Ads",
    location: "Pakistan (Remote / Hybrid)",
    workMode: "remote",
    employmentType: "full-time",
    experienceLevel: "2–4 years",
    salaryRange: "PKR 130,000 – 250,000 / mo",
    currency: "PKR",
    deadline: "",
    status: "open",
    summary:
      "Run ROI-focused Meta and Google acquisition campaigns for local restaurant chains, clinics, and international B2B clients using real CAPI attribution.",
    responsibilities: [
      "Launch, test, and scale Meta Ads and Google Search campaigns with disciplined CPA targets.",
      "Audit ad tracking, Meta CAPI deduplication, and landing page conversion rates.",
      "Deliver concise weekly performance briefs focused on pipeline & revenue, not vanity clicks.",
    ],
    requirements: [
      "Proven track record managing real ad spend with verifiable ROAS / CPL results.",
      "Working fluency in Meta Events Manager, GA4, and ad copywriting.",
    ],
    benefits: [
      "Uncapped retention incentives on winning client accounts",
      "Direct access to senior dev team for instant landing pages",
    ],
    screeningQuestions: [
      "Describe one Meta or Google campaign you managed: budget, niche, and actual cost per lead or ROAS.",
    ],
    createdAt: "2026-12-26T00:00:00.000Z",
    updatedAt: "2026-12-26T00:00:00.000Z",
  },
  {
    id: "job-technical-seo",
    slug: "technical-seo-and-content-strategist",
    title: "Technical SEO & Content Strategist",
    department: "SEO & Content",
    location: "Islamabad / Remote, PK",
    workMode: "hybrid",
    employmentType: "full-time",
    experienceLevel: "2–5 years",
    salaryRange: "PKR 110,000 – 210,000 / mo",
    currency: "PKR",
    deadline: "",
    status: "open",
    summary:
      "Lead technical audits, structured schema architecture, and ranking content clusters for local Pakistani and UK/US service brands.",
    responsibilities: [
      "Execute crawl hygiene, XML sitemap, canonical, and JSON-LD schema audits.",
      "Build high-intent service & city landing briefs that convert organic visitors.",
      "Track rankings and revenue attribution across Search Console and CRM.",
    ],
    requirements: [
      "Solid grasp of on-page, technical, and local SEO fundamentals.",
      "Strong English writing and keyword-mapping precision.",
    ],
    benefits: [
      "Premium SEO toolstack provided",
      "Hybrid flexibility and growth track into Head of Organic",
    ],
    screeningQuestions: [
      "Share one website where your SEO work measurably grew qualified leads or organic clicks.",
    ],
    createdAt: "2026-12-26T00:00:00.000Z",
    updatedAt: "2026-12-26T00:00:00.000Z",
  },
];
