import { useRef, useState, type DragEvent, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Loader2,
  Upload,
} from "lucide-react";
import {
  MAX_CV_BYTES,
  validateCvFile,
  type JobOpening,
} from "@/lib/careers-helpers";
import { toast } from "sonner";

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function JobApplicationForm({ job }: { job: JobOpening }) {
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

  if (confirmation) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-7 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="size-8" />
        </div>
        <h3 className="mt-4 font-display text-2xl font-extrabold text-espresso">
          Application Received!
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
          Thank you for applying, <strong className="text-espresso">{fullName}</strong>. Our hiring
          team has received your details and CV for{" "}
          <strong className="text-espresso">{job.title}</strong>.
        </p>
        <div className="mx-auto mt-5 inline-flex flex-col rounded-2xl border border-emerald-200 bg-white px-6 py-3.5 text-center">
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
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link
            to="/careers"
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-espresso px-5 text-xs font-extrabold text-white transition hover:bg-primary"
          >
            Browse Other Open Roles
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* 1. Personal Details */}
      <div>
        <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-espresso">
          1. Personal Details
        </h3>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-bold text-foreground/80">Full Name *</label>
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

      {/* 2. Experience & Compensation */}
      <div>
        <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-espresso">
          2. Experience &amp; Compensation
        </h3>
        <div className="grid gap-3.5 sm:grid-cols-2">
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
              placeholder={
                job.currency === "PKR" ? "e.g. PKR 180,000" : `e.g. ${job.currency} 2,500`
              }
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

      {/* 3. CV Upload */}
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
          className={`cursor-pointer rounded-2xl border-2 border-dashed p-5 text-center transition ${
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
            <div className="flex flex-col items-center gap-1">
              <FileText className="size-7 text-emerald-600" />
              <p className="text-sm font-bold text-espresso">{cvFile.name}</p>
              <p className="text-xs text-muted-foreground">
                {formatFileSize(cvFile.size)} · Click to replace
              </p>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-1">
              <Upload className="size-7 text-primary" />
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

      {/* 4. Role Screening Questions */}
      {job.screeningQuestions.length > 0 && (
        <div>
          <h3 className="mb-3 text-xs font-extrabold uppercase tracking-wider text-espresso">
            4. Role Screening Questions
          </h3>
          <div className="space-y-3.5">
            {job.screeningQuestions.map((q, idx) => (
              <div key={idx}>
                <label className="mb-1 block text-xs font-bold text-foreground/85">{q}</label>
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

      {/* 5. Cover Note */}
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

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-espresso px-7 text-sm font-extrabold text-white transition hover:bg-primary disabled:opacity-60"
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
      <p className="text-center text-[11px] text-muted-foreground">
        Confirmation email sent instantly upon submission with your tracking reference ID.
      </p>
    </form>
  );
}
