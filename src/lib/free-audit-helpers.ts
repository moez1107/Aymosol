export interface AuditCategoryScore {
  key: "seo" | "speed" | "meta" | "mobile";
  label: string;
  score: number;
}

export interface AuditCheckItem {
  id: string;
  category: "seo" | "speed" | "meta" | "mobile";
  label: string;
  passed: boolean;
  severity: "critical" | "high" | "medium" | "low";
  detail: string;
  fix: string;
}

export interface LiveAuditReport {
  url: string;
  hostname: string;
  scannedAt: string;
  overallScore: number;
  grade: "A" | "B" | "C" | "D" | "F";
  categories: AuditCategoryScore[];
  checks: AuditCheckItem[];
  responseMs: number;
  htmlSizeKb: number;
  hasPageSpeed: boolean;
  lcpDisplay?: string;
  clsDisplay?: string;
  summary: string;
  topFixes: string[];
}

export interface PageSpeedMetrics {
  performance: number | null;
  seo: number | null;
  accessibility: number | null;
  bestPractices: number | null;
  lcp?: string;
  cls?: string;
}

function escapeHtml(raw: unknown): string {
  return String(raw ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function scoreToGrade(score: number): "A" | "B" | "C" | "D" | "F" {
  if (score >= 90) return "A";
  if (score >= 78) return "B";
  if (score >= 62) return "C";
  if (score >= 45) return "D";
  return "F";
}

function extractMetaContent(html: string, attrName: string, attrValue: string): string {
  const escaped = attrValue.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re1 = new RegExp(
    `<meta[^>]+${attrName}=["']${escaped}["'][^>]+content=["']([^"']*)["']`,
    "i",
  );
  const re2 = new RegExp(
    `<meta[^>]+content=["']([^"']*)["'][^>]+${attrName}=["']${escaped}["']`,
    "i",
  );
  return (html.match(re1)?.[1] ?? html.match(re2)?.[1] ?? "").trim();
}

export function normalizeDomainInput(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 300) return null;
  try {
    const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const u = new URL(withProto);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    if (u.username || u.password) return null;
    if (!u.hostname || !u.hostname.includes(".")) return null;
    u.hash = "";
    return u;
  } catch {
    return null;
  }
}

export function evaluateHtmlAudit(params: {
  html: string;
  finalUrl: string;
  responseMs: number;
  htmlBytes: number;
  isHttps: boolean;
  pageSpeed?: PageSpeedMetrics | null;
}): LiveAuditReport {
  const { html, finalUrl, responseMs, htmlBytes, isHttps, pageSpeed } = params;
  const hostname = (() => {
    try {
      return new URL(finalUrl).hostname.replace(/^www\./i, "");
    } catch {
      return finalUrl;
    }
  })();

  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = (titleMatch?.[1] ?? "").replace(/\s+/g, " ").trim();
  const metaDesc = extractMetaContent(html, "name", "description");
  const viewport = extractMetaContent(html, "name", "viewport");
  const robots = extractMetaContent(html, "name", "robots");
  const ogTitle = extractMetaContent(html, "property", "og:title");
  const ogImage = extractMetaContent(html, "property", "og:image");
  const canonicalMatch = html.match(/<link[^>]+rel=["']canonical["'][^>]*>/i);
  const hasCanonical = Boolean(canonicalMatch);
  const h1Count = (html.match(/<h1\b/gi) ?? []).length;
  const hasSchema = /application\/ld\+json/i.test(html);
  const hasLangAttr = /<html[^>]+lang=["'][a-z]{2}/i.test(html);

  const imgs = html.match(/<img\b[^>]*>/gi) ?? [];
  const imgsWithoutAlt = imgs.filter((tag) => !/\balt\s*=\s*["'][^"']*["']/i.test(tag)).length;
  const scriptsCount = (html.match(/<script\b/gi) ?? []).length;
  const hasTapViewport = /width\s*=\s*device-width/i.test(viewport);
  const noIndexBlocked = /noindex/i.test(robots);
  const htmlSizeKb = Math.max(1, Math.round(htmlBytes / 1024));

  const checks: AuditCheckItem[] = [
    {
      id: "https",
      category: "seo",
      label: "HTTPS SSL Security",
      passed: isHttps,
      severity: "critical",
      detail: isHttps
        ? "Site loads securely over HTTPS."
        : "Site is not redirecting to HTTPS — hurts rankings and buyer trust.",
      fix: "Install SSL and force 301 redirect from HTTP to HTTPS.",
    },
    {
      id: "robots_index",
      category: "seo",
      label: "Search Engine Indexability",
      passed: !noIndexBlocked,
      severity: "critical",
      detail: noIndexBlocked
        ? "Robots meta tag contains noindex — Google cannot rank this page."
        : "Page allows search engines to index it.",
      fix: "Remove noindex from public landing pages.",
    },
    {
      id: "h1_structure",
      category: "seo",
      label: "Primary H1 Heading",
      passed: h1Count === 1,
      severity: "high",
      detail:
        h1Count === 1
          ? "Exactly one clear H1 heading found."
          : h1Count === 0
            ? "No H1 heading found on the homepage."
            : `${h1Count} H1 tags detected (best practice is 1 primary H1).`,
      fix: "Use one keyword-rich H1 describing your core offer.",
    },
    {
      id: "canonical",
      category: "seo",
      label: "Canonical Tag",
      passed: hasCanonical,
      severity: "medium",
      detail: hasCanonical
        ? "Canonical URL tag is configured."
        : "Missing canonical tag — risks duplicate URL indexing.",
      fix: "Add <link rel='canonical'> pointing to the preferred URL.",
    },
    {
      id: "schema",
      category: "seo",
      label: "Structured Data (JSON-LD)",
      passed: hasSchema,
      severity: "medium",
      detail: hasSchema
        ? "JSON-LD schema detected for Google & AI search."
        : "No structured data found (Organization/Service/Product schema).",
      fix: "Add JSON-LD schema so Google & AI assistants understand your business.",
    },
    {
      id: "img_alt",
      category: "seo",
      label: "Image Alt Descriptions",
      passed: imgs.length === 0 || imgsWithoutAlt === 0,
      severity: "medium",
      detail:
        imgs.length === 0
          ? "No images detected in initial HTML."
          : imgsWithoutAlt === 0
            ? `All ${imgs.length} images include alt attributes.`
            : `${imgsWithoutAlt} of ${imgs.length} images are missing alt text.`,
      fix: "Add descriptive alt text to every meaningful image.",
    },
    {
      id: "meta_title",
      category: "meta",
      label: "SEO Title Tag",
      passed: title.length >= 20 && title.length <= 65,
      severity: "critical",
      detail: title
        ? `"${title.slice(0, 68)}" (${title.length} chars)`
        : "Missing <title> tag.",
      fix: "Keep title between 30–60 chars with your target keyword first.",
    },
    {
      id: "meta_desc",
      category: "meta",
      label: "Meta Description",
      passed: metaDesc.length >= 70 && metaDesc.length <= 165,
      severity: "high",
      detail: metaDesc
        ? `${metaDesc.length} characters configured.`
        : "Missing meta description — reduces Google click-through rate.",
      fix: "Write a compelling 120–158 character description with a clear CTA.",
    },
    {
      id: "og_tags",
      category: "meta",
      label: "WhatsApp / Social Share Tags",
      passed: Boolean(ogTitle && ogImage),
      severity: "medium",
      detail:
        ogTitle && ogImage
          ? "OpenGraph title and image are configured."
          : !ogTitle && !ogImage
            ? "Missing og:title and og:image — links look broken on WhatsApp & LinkedIn."
            : "Partial OpenGraph tags (add both og:title and og:image).",
      fix: "Add og:title, og:description, and a 1200×630 og:image.",
    },
    {
      id: "html_lang",
      category: "meta",
      label: "HTML Language Attribute",
      passed: hasLangAttr,
      severity: "low",
      detail: hasLangAttr ? "Language attribute declared on <html>." : "Missing lang attribute on <html>.",
      fix: 'Add lang="en" (or your primary language) to <html>.',
    },
    {
      id: "ttfb",
      category: "speed",
      label: "Server Response Time (TTFB)",
      passed: responseMs <= 1200,
      severity: "high",
      detail: `${(responseMs / 1000).toFixed(2)}s initial server response.`,
      fix: "Enable edge caching/CDN and optimize slow server queries.",
    },
    {
      id: "html_weight",
      category: "speed",
      label: "HTML Document Weight",
      passed: htmlSizeKb <= 300,
      severity: "medium",
      detail: `${htmlSizeKb} KB initial HTML payload.`,
      fix: "Minify HTML/inline scripts and remove bloated unused markup.",
    },
    {
      id: "script_count",
      category: "speed",
      label: "Script Load Footprint",
      passed: scriptsCount <= 20,
      severity: "medium",
      detail: `${scriptsCount} <script> tags detected in initial HTML.`,
      fix: "Defer non-critical third-party scripts and consolidate tracking tags.",
    },
    {
      id: "viewport_mobile",
      category: "mobile",
      label: "Mobile Viewport Setup",
      passed: hasTapViewport,
      severity: "critical",
      detail: hasTapViewport
        ? "Responsive width=device-width viewport detected."
        : "Missing responsive viewport — site zooms out tiny on phones.",
      fix: 'Add <meta name="viewport" content="width=device-width, initial-scale=1">.',
    },
    ...(pageSpeed?.lcp
      ? [
          {
            id: "cwv_lcp",
            category: "mobile" as const,
            label: "Mobile Largest Contentful Paint (LCP)",
            passed: Number.parseFloat(pageSpeed.lcp) <= 2.8,
            severity: "high" as const,
            detail: `Measured mobile LCP: ${pageSpeed.lcp}`,
            fix: "Preload hero image in WebP/AVIF and defer render-blocking CSS/JS.",
          },
        ]
      : []),
  ];

  const calcCategoryScore = (cat: AuditCategoryScore["key"], fallbackOverride?: number | null) => {
    const items = checks.filter((c) => c.category === cat);
    if (items.length === 0) return fallbackOverride ?? 75;
    const weights = { critical: 3, high: 2, medium: 1.2, low: 0.7 };
    let totalW = 0;
    let passedW = 0;
    for (const item of items) {
      const w = weights[item.severity];
      totalW += w;
      if (item.passed) passedW += w;
    }
    const localScore = Math.round((passedW / totalW) * 100);
    if (typeof fallbackOverride === "number") {
      return Math.round(localScore * 0.45 + fallbackOverride * 0.55);
    }
    return localScore;
  };

  const seoScore = calcCategoryScore("seo", pageSpeed?.seo ?? null);
  const speedScore = calcCategoryScore("speed", pageSpeed?.performance ?? null);
  const metaScore = calcCategoryScore("meta");
  const mobileScore = calcCategoryScore("mobile", pageSpeed?.performance ?? null);

  const categories: AuditCategoryScore[] = [
    { key: "seo", label: "SEO", score: seoScore },
    { key: "speed", label: "Speed", score: speedScore },
    { key: "meta", label: "Meta & Social", score: metaScore },
    { key: "mobile", label: "Mobile UX", score: mobileScore },
  ];

  const overallScore = Math.round((seoScore + speedScore + metaScore + mobileScore) / 4);
  const failed = checks.filter((c) => !c.passed);
  const priorityOrder = { critical: 0, high: 1, medium: 2, low: 3 };
  const sortedFailed = [...failed].sort(
    (a, b) => priorityOrder[a.severity] - priorityOrder[b.severity],
  );
  const topFixes = sortedFailed.slice(0, 4).map((c) => `${c.label}: ${c.fix}`);

  const summary =
    failed.length === 0
      ? `${hostname} passed all core checks with a strong ${overallScore}/100 score.`
      : `${hostname} scored ${overallScore}/100 with ${failed.length} issue${failed.length === 1 ? "" : "s"} potentially limiting Google rankings, mobile speed, and conversion rate.`;

  return {
    url: finalUrl,
    hostname,
    scannedAt: new Date().toISOString(),
    overallScore,
    grade: scoreToGrade(overallScore),
    categories,
    checks,
    responseMs,
    htmlSizeKb,
    hasPageSpeed: Boolean(pageSpeed),
    ...(pageSpeed?.lcp ? { lcpDisplay: pageSpeed.lcp } : {}),
    ...(pageSpeed?.cls ? { clsDisplay: pageSpeed.cls } : {}),
    summary,
    topFixes,
  };
}

export function buildAuditReportEmail(params: {
  name: string;
  report: LiveAuditReport;
  bookUrl: string;
}): { subject: string; text: string; html: string } {
  const { name, report, bookUrl } = params;
  const safeName = escapeHtml(name || "there");
  const safeHost = escapeHtml(report.hostname);
  const subject = `Your Free Website Audit: ${report.hostname} scored ${report.overallScore}/100 (Grade ${report.grade})`;

  const catRows = report.categories
    .map(
      (c) =>
        `<tr><td style="padding:8px 0;color:#4b5563;font-size:14px;">${escapeHtml(c.label)}</td><td style="padding:8px 0;text-align:right;font-weight:700;color:${c.score >= 80 ? "#059669" : c.score >= 60 ? "#d97706" : "#dc2626"};">${c.score}/100</td></tr>`,
    )
    .join("");

  const fixRows = report.checks
    .filter((c) => !c.passed)
    .slice(0, 8)
    .map(
      (c) =>
        `<li style="margin:0 0 10px;line-height:1.5;"><strong>${escapeHtml(c.label)}</strong> (${escapeHtml(c.severity.toUpperCase())}) — ${escapeHtml(c.detail)}<br/><span style="color:#4f46e5;">Fix:</span> ${escapeHtml(c.fix)}</li>`,
    )
    .join("");

  const text = [
    `Hi ${name || "there"},`,
    ``,
    `Here is your live SEO & Speed Audit report for ${report.hostname}.`,
    `Overall Score: ${report.overallScore}/100 (Grade ${report.grade})`,
    ...report.categories.map((c) => `- ${c.label}: ${c.score}/100`),
    ``,
    report.topFixes.length > 0
      ? `Top Fixes:\n${report.topFixes.map((f, i) => `${i + 1}. ${f}`).join("\n")}`
      : "Great news — all core checks passed!",
    ``,
    `Want our team to fix these issues fast? Book a free 20-min walkthrough: ${bookUrl}`,
    ``,
    `— Aymo Digital`,
  ].join("\n");

  const html = `
  <div style="font-family:Inter,system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:28px 24px;background:#faf8f5;color:#261a14;border-radius:16px;border:1px solid #e5e0d8;">
    <p style="margin:0 0 6px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#4f46e5;">Live SEO &amp; Speed Audit</p>
    <h1 style="margin:0 0 8px;font-size:22px;">${safeHost} — ${report.overallScore}/100 (Grade ${report.grade})</h1>
    <p style="margin:0 0 20px;font-size:14px;color:#5c4d44;line-height:1.6;">Hi ${safeName}, ${escapeHtml(report.summary)}</p>
    <div style="background:#ffffff;border:1px solid #e5e0d8;border-radius:12px;padding:16px 20px;margin-bottom:20px;">
      <table style="width:100%;border-collapse:collapse;">${catRows}</table>
    </div>
    ${
      fixRows
        ? `<h2 style="font-size:15px;margin:0 0 10px;">Priority Issues to Fix</h2><ul style="margin:0 0 22px;padding-left:18px;font-size:13px;color:#374151;">${fixRows}</ul>`
        : `<p style="font-size:13px;color:#059669;font-weight:600;margin-bottom:22px;">All core technical checks passed!</p>`
    }
    <div style="text-align:center;margin:24px 0 8px;">
      <a href="${escapeHtml(bookUrl)}" style="display:inline-block;background:#261a14;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;padding:12px 24px;border-radius:10px;">Book a Free Fix Walkthrough</a>
    </div>
  </div>`;

  return { subject, text, html };
}
