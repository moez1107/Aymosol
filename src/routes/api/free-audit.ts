import crypto from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { safeFetch } from "@/lib/audit-guard.server";
import {
  buildAuditReportEmail,
  evaluateHtmlAudit,
  normalizeDomainInput,
  type LiveAuditReport,
  type PageSpeedMetrics,
} from "@/lib/free-audit-helpers";
import { compareAuditReports } from "@/lib/batch2-helpers";
import {
  calculateLeadScore,
  formatReferralMarker,
  normalizeReferralCode,
} from "@/lib/growth-ops-helpers";
import { formatAttributionBlock, sanitizeAttribution } from "@/lib/drip-attribution";
import {
  sendUnifiedEmail,
  triggerInboundLeadNotification,
} from "@/lib/integrations.server";
import {
  getSupabaseServerConfigIssue,
  isSupabaseServerReady,
} from "@/integrations/supabase/server-env";

const AuditActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("scan"),
    url: z.string().trim().min(4, "Enter a valid website domain (e.g. yourbrand.com).").max(300),
  }),
  z.object({
    action: z.literal("compare"),
    url: z.string().trim().min(4, "Enter your website domain.").max(300),
    competitorUrl: z.string().trim().min(4, "Enter a competitor website domain.").max(300),
  }),
  z.object({
    action: z.literal("send_report"),
    name: z.string().trim().min(2, "Enter your name.").max(120),
    email: z.string().trim().email("Enter a valid email address.").max(180),
    phone: z.string().trim().max(40).optional(),
    company: z.string().trim().max(140).optional(),
    refCode: z.string().trim().max(32).optional(),
    report: z.object({
      url: z.string().trim().min(4).max(300),
      hostname: z.string().trim().min(2).max(160),
      scannedAt: z.string().trim().max(40),
      overallScore: z.number().min(0).max(100),
      grade: z.enum(["A", "B", "C", "D", "F"]),
      categories: z.array(
        z.object({
          key: z.enum(["seo", "speed", "meta", "mobile"]),
          label: z.string().max(40),
          score: z.number().min(0).max(100),
        }),
      ),
      checks: z.array(
        z.object({
          id: z.string().max(60),
          category: z.enum(["seo", "speed", "meta", "mobile"]),
          label: z.string().max(100),
          passed: z.boolean(),
          severity: z.enum(["critical", "high", "medium", "low"]),
          detail: z.string().max(300),
          fix: z.string().max(300),
        }),
      ),
      responseMs: z.number().min(0).max(60000),
      htmlSizeKb: z.number().min(0).max(20000),
      hasPageSpeed: z.boolean(),
      summary: z.string().max(400),
      topFixes: z.array(z.string().max(300)),
    }),
    attribution: z
      .object({
        utm_source: z.string().trim().max(80).optional(),
        utm_medium: z.string().trim().max(80).optional(),
        utm_campaign: z.string().trim().max(120).optional(),
        utm_term: z.string().trim().max(100).optional(),
        utm_content: z.string().trim().max(100).optional(),
        fbclid: z.string().trim().max(160).optional(),
        gclid: z.string().trim().max(160).optional(),
        landing_page: z.string().trim().max(180).optional(),
        referrer: z.string().trim().max(180).optional(),
        captured_at: z.string().trim().max(40).optional(),
      })
      .optional(),
  }),
]);

const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 12;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRate(request: Request, suffix: string): boolean {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = crypto.createHash("sha256").update(`${ip}:${suffix}`).digest("hex").slice(0, 16);
  const now = Date.now();
  const entry = rateBuckets.get(key);
  if (!entry || now > entry.resetAt) {
    if (rateBuckets.size > 5000) rateBuckets.clear();
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_MAX) return false;
  entry.count += 1;
  return true;
}

async function fetchPageSpeedQuick(url: string): Promise<PageSpeedMetrics | null> {
  try {
    const q = new URLSearchParams({ url, strategy: "mobile" });
    q.append("category", "performance");
    q.append("category", "seo");
    const res = await fetch(
      `https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${q.toString()}`,
      { signal: AbortSignal.timeout(9500) },
    );
    if (!res.ok) return null;
    const json = (await res.json()) as {
      lighthouseResult?: {
        categories?: Record<string, { score: number | null }>;
        audits?: Record<string, { displayValue?: string }>;
      };
    };
    const c = json.lighthouseResult?.categories;
    if (!c) return null;
    const pct = (k: string) =>
      c[k]?.score == null ? null : Math.round((c[k]!.score as number) * 100);
    const a = json.lighthouseResult?.audits ?? {};
    return {
      performance: pct("performance"),
      seo: pct("seo"),
      accessibility: null,
      bestPractices: null,
      ...(a["largest-contentful-paint"]?.displayValue
        ? { lcp: a["largest-contentful-paint"].displayValue }
        : {}),
      ...(a["cumulative-layout-shift"]?.displayValue
        ? { cls: a["cumulative-layout-shift"].displayValue }
        : {}),
    };
  } catch {
    return null;
  }
}

async function scanSingleDomain(
  rawUrl: string,
): Promise<{ ok: true; report: LiveAuditReport } | { ok: false; error: string; status: number }> {
  const targetUrl = normalizeDomainInput(rawUrl);
  if (!targetUrl) {
    return {
      ok: false,
      error: "Enter a valid public domain like yourbrand.com.",
      status: 400,
    };
  }

  const t0 = Date.now();
  let html = "";
  let bytes = 0;
  let finalUrl = targetUrl.toString();
  let status = 200;

  try {
    const resp = await safeFetch(targetUrl, {
      headers: {
        "user-agent": "AymoDigitalAuditBot/1.0 (+https://www.aymo.digital/free-audit)",
        accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(10_000),
    });
    status = resp.status;
    finalUrl = resp.url || targetUrl.toString();
    const reader = resp.body?.getReader();
    if (reader) {
      const dec = new TextDecoder();
      while (bytes < 1_000_000) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.length;
        html += dec.decode(value, { stream: true });
      }
      await reader.cancel().catch(() => {});
    } else {
      html = await resp.text();
      bytes = Buffer.byteLength(html, "utf8");
    }
  } catch {
    return {
      ok: false,
      error: "We could not reach that website (it may be offline, private, or blocking scanners).",
      status: 422,
    };
  }

  if (status >= 400 && html.length < 500) {
    return {
      ok: false,
      error: `That website returned HTTP ${status}. Check the domain and try again.`,
      status: 422,
    };
  }

  const responseMs = Math.max(50, Date.now() - t0);
  const pageSpeed = await fetchPageSpeedQuick(finalUrl);
  const report = evaluateHtmlAudit({
    html,
    finalUrl,
    responseMs,
    htmlBytes: bytes,
    isHttps: finalUrl.toLowerCase().startsWith("https://"),
    pageSpeed,
  });

  return { ok: true, report };
}

export const Route = createFileRoute("/api/free-audit")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        if (!checkRate(request, "audit")) {
          return Response.json(
            { ok: false, error: "Too many scans. Please wait a minute before trying again." },
            { status: 429 },
          );
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
        }

        const parsed = AuditActionSchema.safeParse(raw);
        if (!parsed.success) {
          const msg = parsed.error.issues[0]?.message || "Invalid request.";
          return Response.json({ ok: false, error: msg }, { status: 400 });
        }

        if (parsed.data.action === "scan") {
          const res = await scanSingleDomain(parsed.data.url);
          if (!res.ok) {
            return Response.json({ ok: false, error: res.error }, { status: res.status });
          }
          return Response.json(
            { ok: true, report: res.report },
            { headers: { "cache-control": "no-store" } },
          );
        }

        if (parsed.data.action === "compare") {
          const [yoursRes, compRes] = await Promise.all([
            scanSingleDomain(parsed.data.url),
            scanSingleDomain(parsed.data.competitorUrl),
          ]);
          if (!yoursRes.ok) {
            return Response.json(
              { ok: false, error: `Your site: ${yoursRes.error}` },
              { status: yoursRes.status },
            );
          }
          if (!compRes.ok) {
            return Response.json(
              { ok: false, error: `Competitor site: ${compRes.error}` },
              { status: compRes.status },
            );
          }
          const battlecard = compareAuditReports(yoursRes.report, compRes.report);
          return Response.json(
            { ok: true, battlecard },
            { headers: { "cache-control": "no-store" } },
          );
        }

        // ── SEND FULL AUDIT REPORT & SAVE SCORED LEAD ──
        const { name, email, phone, company, report, refCode, attribution } = parsed.data;
        const cleanAttr = sanitizeAttribution(attribution);
        const cleanRef = normalizeReferralCode(refCode);
        const scoreRes = calculateLeadScore({
          email,
          phone: phone ?? null,
          company: company ?? null,
          source: "audit",
          attribution: cleanAttr ?? null,
          hasReferral: Boolean(cleanRef),
        });

        const attrBlock = formatAttributionBlock(cleanAttr);
        const noteLines = [
          `[FREE_AUDIT] ${report.hostname} — Overall ${report.overallScore}/100 (Grade ${report.grade})`,
          `[LEAD_SCORE] ${scoreRes.score}/100 (${scoreRes.temperature.toUpperCase()})`,
          `Top issues: ${report.topFixes.slice(0, 3).join(" | ") || "None"}`,
          cleanRef ? formatReferralMarker(cleanRef) : "",
          attrBlock || "",
        ]
          .filter(Boolean)
          .join("\n");

        if (isSupabaseServerReady() && !getSupabaseServerConfigIssue()) {
          try {
            const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
            await supabaseAdmin.from("leads").insert({
              name,
              email: email.toLowerCase(),
              phone: phone || null,
              company: company || report.hostname,
              service: "SEO & Speed Audit Fix",
              source: "audit",
              stage: "new",
              priority: scoreRes.temperature === "hot" ? "high" : scoreRes.temperature === "warm" ? "medium" : "low",
              value_usd: 0,
              notes: noteLines,
            });
            await supabaseAdmin.from("contact_messages").insert({
              name,
              email: email.toLowerCase(),
              phone: phone || null,
              subject: `Free Website Audit Report: ${report.hostname} (${report.overallScore}/100)`,
              message: noteLines,
            });
          } catch {
            // Non-blocking DB mirror
          }
        }

        const emailPayload = buildAuditReportEmail({
          name,
          report: report as LiveAuditReport,
          bookUrl: "https://www.aymo.digital/book",
        });

        await sendUnifiedEmail({
          to: email.toLowerCase(),
          subject: emailPayload.subject,
          text: emailPayload.text,
          html: emailPayload.html,
          eventType: "free_audit_report",
        }).catch(() => {});

        void triggerInboundLeadNotification({
          source: "contact",
          name,
          email: email.toLowerCase(),
          ...(phone ? { phone } : {}),
          ...(company ? { company } : {}),
          service: `SEO Audit (${report.hostname} · ${report.overallScore}/100 · ${scoreRes.temperature.toUpperCase()})`,
          details: noteLines,
          ...(cleanAttr ? { attribution: cleanAttr } : {}),
        }).catch(() => {});

        return Response.json({
          ok: true,
          leadScore: scoreRes,
        });
      },
    },
  },
});
