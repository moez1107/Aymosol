export interface AttributionData {
  utm_source?: string | undefined;
  utm_medium?: string | undefined;
  utm_campaign?: string | undefined;
  utm_term?: string | undefined;
  utm_content?: string | undefined;
  fbclid?: string | undefined;
  gclid?: string | undefined;
  landing_page?: string | undefined;
  referrer?: string | undefined;
  captured_at?: string | undefined;
}

export interface DripStepConfig {
  enabled: boolean;
  delayHours: number;
  emailEnabled: boolean;
  whatsappEnabled: boolean;
  subject: string;
  emailBody: string;
  whatsappBody: string;
}

export interface DripEngineConfig {
  enabled: boolean;
  day2: DripStepConfig;
  day7: DripStepConfig;
  digestEnabled: boolean;
  digestFrequency: "daily" | "weekly" | "both";
  digestEmailEnabled: boolean;
  digestWhatsappEnabled: boolean;
  updatedAt?: string | undefined;
}

export const DEFAULT_DRIP_CONFIG: DripEngineConfig = {
  enabled: true,
  day2: {
    enabled: true,
    delayHours: 48,
    emailEnabled: true,
    whatsappEnabled: true,
    subject: "Quick follow-up on {{service}} — AYMO DIGITAL",
    emailBody:
      "Hi {{first_name}},\n\nJust following up on your recent inquiry about {{service}}. Happy to share a tailored roadmap, timeline, and ballpark investment whenever you have a minute.\n\nWould a quick 15-minute call work this week? Simply reply to this email or message us directly.",
    whatsappBody:
      "Hi {{first_name}}! Following up on your {{service}} inquiry with AYMO DIGITAL. Would you like us to send a quick roadmap & pricing estimate, or hop on a 15-min call?",
  },
  day7: {
    enabled: true,
    delayHours: 168,
    emailEnabled: true,
    whatsappEnabled: false,
    subject: "Still planning {{service}}? Here's how we can help",
    emailBody:
      "Hi {{first_name}},\n\nWe know priorities get busy — just checking in one last time about {{service}}{{company_clause}}. Whenever you're ready, we can prepare a focused proposal with clear milestones and deliverables.\n\nReply anytime to pick up right where we left off.",
    whatsappBody:
      "Hi {{first_name}}, checking in from AYMO DIGITAL regarding {{service}}. No rush at all — reply whenever you'd like us to share a custom proposal or case studies.",
  },
  digestEnabled: true,
  digestFrequency: "both",
  digestEmailEnabled: true,
  digestWhatsappEnabled: true,
};

export const CLOSED_LEAD_STAGES = new Set([
  "won",
  "lost",
  "closed",
  "closed_won",
  "closed_lost",
  "replied",
  "converted",
  "archived",
  "disqualified",
  "spam",
  "cancelled",
]);

export function sanitizeAttrToken(raw: unknown, maxLen = 120): string | undefined {
  if (typeof raw !== "string") return undefined;
  const cleaned = raw
    .replace(/[\r\n|]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
  return cleaned || undefined;
}

export function sanitizeAttribution(raw: unknown): AttributionData | undefined {
  if (!raw || typeof raw !== "object") return undefined;
  const obj = raw as Record<string, unknown>;
  const data: AttributionData = {};
  const utmSource = sanitizeAttrToken(obj["utm_source"], 80);
  const utmMedium = sanitizeAttrToken(obj["utm_medium"], 80);
  const utmCampaign = sanitizeAttrToken(obj["utm_campaign"], 120);
  const utmTerm = sanitizeAttrToken(obj["utm_term"], 100);
  const utmContent = sanitizeAttrToken(obj["utm_content"], 100);
  const fbclid = sanitizeAttrToken(obj["fbclid"], 160);
  const gclid = sanitizeAttrToken(obj["gclid"], 160);
  const landingPage = sanitizeAttrToken(obj["landing_page"], 180);
  const referrer = sanitizeAttrToken(obj["referrer"], 180);
  const capturedAt = sanitizeAttrToken(obj["captured_at"], 40);

  if (utmSource) data.utm_source = utmSource;
  if (utmMedium) data.utm_medium = utmMedium;
  if (utmCampaign) data.utm_campaign = utmCampaign;
  if (utmTerm) data.utm_term = utmTerm;
  if (utmContent) data.utm_content = utmContent;
  if (fbclid) data.fbclid = fbclid;
  if (gclid) data.gclid = gclid;
  if (landingPage) data.landing_page = landingPage;
  if (referrer) data.referrer = referrer;
  if (capturedAt) data.captured_at = capturedAt;

  return Object.keys(data).length > 0 ? data : undefined;
}

/**
 * Formats attribution as a compact single-line marker stored inside lead/booking/quote notes
 * so no SQL migration is required and attribution stays human-readable in CRM.
 */
export function formatAttributionBlock(attr?: AttributionData | null): string {
  const clean = sanitizeAttribution(attr);
  if (!clean) return "";
  const parts: string[] = [];
  if (clean.utm_source) parts.push(`utm_source=${clean.utm_source}`);
  if (clean.utm_medium) parts.push(`utm_medium=${clean.utm_medium}`);
  if (clean.utm_campaign) parts.push(`utm_campaign=${clean.utm_campaign}`);
  if (clean.utm_term) parts.push(`utm_term=${clean.utm_term}`);
  if (clean.utm_content) parts.push(`utm_content=${clean.utm_content}`);
  if (clean.fbclid) parts.push(`fbclid=${clean.fbclid}`);
  if (clean.gclid) parts.push(`gclid=${clean.gclid}`);
  if (clean.landing_page) parts.push(`landing=${clean.landing_page}`);
  if (clean.referrer) parts.push(`referrer=${clean.referrer}`);
  if (parts.length === 0) return "";
  return `[ATTRIBUTION] ${parts.join(" | ")}`;
}

export function parseAttributionBlock(text?: string | null): AttributionData | null {
  if (!text) return null;
  const line = text
    .split(/\r?\n/)
    .find((l) => l.trimStart().startsWith("[ATTRIBUTION]"));
  if (!line) return null;
  const payload = line.trim().slice("[ATTRIBUTION]".length).trim();
  if (!payload) return null;

  const result: AttributionData = {};
  for (const seg of payload.split("|")) {
    const idx = seg.indexOf("=");
    if (idx <= 0) continue;
    const key = seg.slice(0, idx).trim();
    const val = sanitizeAttrToken(seg.slice(idx + 1), 180);
    if (!val) continue;
    if (key === "utm_source") result.utm_source = val;
    else if (key === "utm_medium") result.utm_medium = val;
    else if (key === "utm_campaign") result.utm_campaign = val;
    else if (key === "utm_term") result.utm_term = val;
    else if (key === "utm_content") result.utm_content = val;
    else if (key === "fbclid") result.fbclid = val;
    else if (key === "gclid") result.gclid = val;
    else if (key === "landing") result.landing_page = val;
    else if (key === "referrer") result.referrer = val;
  }
  return Object.keys(result).length > 0 ? result : null;
}

export function summarizeAttributionLabel(attr?: AttributionData | null): string {
  if (!attr) return "Direct / Website";
  if (attr.fbclid) {
    return attr.utm_campaign ? `Meta Ads (${attr.utm_campaign})` : "Meta Ads";
  }
  if (attr.gclid) {
    return attr.utm_campaign ? `Google Ads (${attr.utm_campaign})` : "Google Ads";
  }
  const src = (attr.utm_source || "").toLowerCase();
  const med = (attr.utm_medium || "").toLowerCase();
  if (src.includes("facebook") || src.includes("instagram") || src.includes("meta") || src === "fb" || src === "ig") {
    const ch = med.includes("cpc") || med.includes("paid") || med.includes("ad") ? "Meta Ads" : "Meta Social";
    return attr.utm_campaign ? `${ch} (${attr.utm_campaign})` : ch;
  }
  if (src.includes("google")) {
    const ch = med.includes("cpc") || med.includes("paid") || med.includes("ppc") ? "Google Ads" : "Google Search";
    return attr.utm_campaign ? `${ch} (${attr.utm_campaign})` : ch;
  }
  if (src) {
    const label = med ? `${attr.utm_source} / ${attr.utm_medium}` : attr.utm_source!;
    return attr.utm_campaign ? `${label} (${attr.utm_campaign})` : label;
  }
  if (attr.referrer) {
    try {
      const host = new URL(attr.referrer).hostname.replace(/^www\./, "");
      if (host.includes("google.")) return "Google Search";
      if (host.includes("bing.")) return "Bing Search";
      if (host.includes("facebook.") || host.includes("instagram.") || host.includes("fb.com")) return "Meta Social";
      if (host.includes("linkedin.")) return "LinkedIn";
      if (host.includes("tiktok.")) return "TikTok";
      if (host.includes("youtube.")) return "YouTube";
      if (host) return `Referral (${host})`;
    } catch {
      return "Referral";
    }
  }
  return "Direct / Website";
}

export function classifyAttributionChannel(attr?: AttributionData | null): string {
  if (!attr) return "Direct";
  const src = (attr.utm_source || "").toLowerCase();
  const med = (attr.utm_medium || "").toLowerCase();
  if (attr.fbclid || ((src.includes("facebook") || src.includes("instagram") || src.includes("meta") || src === "fb" || src === "ig") && (med.includes("cpc") || med.includes("paid") || med.includes("ad")))) {
    return "Meta Ads";
  }
  if (attr.gclid || (src.includes("google") && (med.includes("cpc") || med.includes("paid") || med.includes("ppc")))) {
    return "Google Ads";
  }
  if (src.includes("google") || src.includes("bing") || med === "organic") {
    return "Organic Search";
  }
  if (src.includes("facebook") || src.includes("instagram") || src.includes("linkedin") || src.includes("tiktok") || src.includes("youtube") || med === "social") {
    return "Social";
  }
  if (src) return attr.utm_source!;
  if (attr.referrer) {
    try {
      const host = new URL(attr.referrer).hostname.replace(/^www\./, "");
      if (host.includes("google.") || host.includes("bing.") || host.includes("duckduckgo.") || host.includes("yahoo.")) {
        return "Organic Search";
      }
      if (host.includes("facebook.") || host.includes("instagram.") || host.includes("linkedin.") || host.includes("tiktok.") || host.includes("x.com") || host.includes("twitter.") || host.includes("youtube.")) {
        return "Social";
      }
      if (host && !host.includes("aymo.digital")) return "Referral";
    } catch {
      return "Referral";
    }
  }
  return "Direct";
}

export function escapeEmailHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function renderDripTemplate(
  template: string,
  vars: { name?: string | null | undefined; service?: string | null | undefined; company?: string | null | undefined },
): string {
  const safeName = (vars.name || "there").trim() || "there";
  const firstName = safeName.split(/\s+/)[0] || safeName;
  const safeService = (vars.service || "your project").trim() || "your project";
  const safeCompany = (vars.company || "").trim();
  const companyClause = safeCompany ? ` for ${safeCompany}` : "";

  return template
    .replace(/\{\{\s*name\s*\}\}/gi, safeName)
    .replace(/\{\{\s*first_name\s*\}\}/gi, firstName)
    .replace(/\{\{\s*service\s*\}\}/gi, safeService)
    .replace(/\{\{\s*company\s*\}\}/gi, safeCompany || "your company")
    .replace(/\{\{\s*company_clause\s*\}\}/gi, companyClause);
}

export function normalizeDripConfig(raw: unknown): DripEngineConfig {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const normStep = (input: unknown, fallback: DripStepConfig): DripStepConfig => {
    const s = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
    const delayNum = Number(s["delayHours"]);
    return {
      enabled: typeof s["enabled"] === "boolean" ? s["enabled"] : fallback.enabled,
      delayHours: Number.isFinite(delayNum) && delayNum >= 1 && delayNum <= 2160 ? Math.round(delayNum) : fallback.delayHours,
      emailEnabled: typeof s["emailEnabled"] === "boolean" ? s["emailEnabled"] : fallback.emailEnabled,
      whatsappEnabled: typeof s["whatsappEnabled"] === "boolean" ? s["whatsappEnabled"] : fallback.whatsappEnabled,
      subject: typeof s["subject"] === "string" && s["subject"].trim() ? s["subject"].trim().slice(0, 180) : fallback.subject,
      emailBody: typeof s["emailBody"] === "string" && s["emailBody"].trim() ? s["emailBody"].trim().slice(0, 3000) : fallback.emailBody,
      whatsappBody: typeof s["whatsappBody"] === "string" && s["whatsappBody"].trim() ? s["whatsappBody"].trim().slice(0, 1200) : fallback.whatsappBody,
    };
  };

  const freq = obj["digestFrequency"];
  const digestFrequency: "daily" | "weekly" | "both" =
    freq === "daily" || freq === "weekly" || freq === "both" ? freq : DEFAULT_DRIP_CONFIG.digestFrequency;

  return {
    enabled: typeof obj["enabled"] === "boolean" ? obj["enabled"] : DEFAULT_DRIP_CONFIG.enabled,
    day2: normStep(obj["day2"], DEFAULT_DRIP_CONFIG.day2),
    day7: normStep(obj["day7"], DEFAULT_DRIP_CONFIG.day7),
    digestEnabled: typeof obj["digestEnabled"] === "boolean" ? obj["digestEnabled"] : DEFAULT_DRIP_CONFIG.digestEnabled,
    digestFrequency,
    digestEmailEnabled: typeof obj["digestEmailEnabled"] === "boolean" ? obj["digestEmailEnabled"] : DEFAULT_DRIP_CONFIG.digestEmailEnabled,
    digestWhatsappEnabled: typeof obj["digestWhatsappEnabled"] === "boolean" ? obj["digestWhatsappEnabled"] : DEFAULT_DRIP_CONFIG.digestWhatsappEnabled,
    updatedAt: typeof obj["updatedAt"] === "string" ? obj["updatedAt"] : undefined,
  };
}

export function buildDripSentMarker(stepKey: "day2" | "day7", isoNow = new Date().toISOString()): string {
  return `[DRIP:${stepKey}:sent:${isoNow}]`;
}

export function hasDripSentMarker(notes: string | null | undefined, stepKey: "day2" | "day7"): boolean {
  if (!notes) return false;
  return notes.includes(`[DRIP:${stepKey}:sent:`);
}

export interface LeadDripCandidate {
  id: string;
  name: string;
  email: string;
  phone?: string | null | undefined;
  company?: string | null | undefined;
  service?: string | null | undefined;
  stage?: string | null | undefined;
  notes?: string | null | undefined;
  created_at: string;
}

export function isLeadEligibleForDripStep(
  lead: LeadDripCandidate,
  stepKey: "day2" | "day7",
  step: DripStepConfig,
  nowMs = Date.now(),
): { eligible: boolean; reason?: string } {
  if (!step.enabled) return { eligible: false, reason: "step_disabled" };
  if (!step.emailEnabled && !step.whatsappEnabled) return { eligible: false, reason: "no_channels" };

  const stage = (lead.stage || "").trim().toLowerCase();
  if (CLOSED_LEAD_STAGES.has(stage)) return { eligible: false, reason: `stage_${stage}` };

  if (hasDripSentMarker(lead.notes, stepKey)) return { eligible: false, reason: "already_sent" };

  const createdMs = Date.parse(lead.created_at);
  if (!Number.isFinite(createdMs)) return { eligible: false, reason: "invalid_date" };

  const ageHours = (nowMs - createdMs) / 3_600_000;
  if (ageHours < step.delayHours) return { eligible: false, reason: "too_early" };

  // Avoid blasting stale leads older than 45 days when enabling the drip engine
  if (ageHours > 24 * 45) return { eligible: false, reason: "too_old" };

  const hasEmail = Boolean(lead.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email.trim()));
  const hasPhone = Boolean(lead.phone && lead.phone.replace(/\D/g, "").length >= 9);
  if ((!step.emailEnabled || !hasEmail) && (!step.whatsappEnabled || !hasPhone)) {
    return { eligible: false, reason: "no_reachable_contact" };
  }

  return { eligible: true };
}

export interface AttributionLeadRow {
  id: string;
  email?: string | null | undefined;
  stage?: string | null | undefined;
  value_usd?: number | null | undefined;
  notes?: string | null | undefined;
  source?: string | null | undefined;
  created_at?: string | null | undefined;
}

export interface AttributionProposalRow {
  id: string;
  lead_id?: string | null | undefined;
  client_email?: string | null | undefined;
  status?: string | null | undefined;
  total?: number | null | undefined;
  currency?: string | null | undefined;
  created_at?: string | null | undefined;
}

export interface AttributionInvoiceRow {
  id: string;
  proposal_id?: string | null | undefined;
  client_email?: string | null | undefined;
  status?: string | null | undefined;
  total?: number | null | undefined;
  amount_paid?: number | null | undefined;
  currency?: string | null | undefined;
  created_at?: string | null | undefined;
  paid_at?: string | null | undefined;
}

export interface AttributionBucket {
  channel: string;
  campaign: string;
  leads: number;
  wonLeads: number;
  acceptedProposals: number;
  paidRevenueByCurrency: Record<string, number>;
  pipelineValueUsd: number;
  conversionRate: number;
}

export function buildAttributionBreakdown(params: {
  leads: AttributionLeadRow[];
  proposals: AttributionProposalRow[];
  invoices: AttributionInvoiceRow[];
}): AttributionBucket[] {
  const buckets = new Map<string, AttributionBucket>();
  const leadKeyById = new Map<string, string>();
  const leadKeyByEmail = new Map<string, string>();
  const proposalLeadId = new Map<string, string>();

  const ensureBucket = (channel: string, campaign: string) => {
    const key = `${channel}::${campaign}`;
    let b = buckets.get(key);
    if (!b) {
      b = {
        channel,
        campaign,
        leads: 0,
        wonLeads: 0,
        acceptedProposals: 0,
        paidRevenueByCurrency: {},
        pipelineValueUsd: 0,
        conversionRate: 0,
      };
      buckets.set(key, b);
    }
    return { key, bucket: b };
  };

  for (const lead of params.leads) {
    const attr = parseAttributionBlock(lead.notes);
    const channel = attr ? classifyAttributionChannel(attr) : lead.source ? formatLegacySource(lead.source) : "Direct";
    const campaign = attr?.utm_campaign || "—";
    const { key, bucket } = ensureBucket(channel, campaign);
    bucket.leads += 1;
    bucket.pipelineValueUsd += Math.max(0, Number(lead.value_usd || 0));
    const stage = (lead.stage || "").toLowerCase();
    if (stage === "won" || stage === "closed_won" || stage === "converted") {
      bucket.wonLeads += 1;
    }
    leadKeyById.set(lead.id, key);
    if (lead.email) leadKeyByEmail.set(lead.email.trim().toLowerCase(), key);
  }

  for (const prop of params.proposals) {
    if (prop.lead_id) proposalLeadId.set(prop.id, prop.lead_id);
    const emailKey = prop.client_email?.trim().toLowerCase() || "";
    const matchedKey = (prop.lead_id && leadKeyById.get(prop.lead_id)) || (emailKey && leadKeyByEmail.get(emailKey));
    const target = matchedKey ? buckets.get(matchedKey) : ensureBucket("Direct", "—").bucket;
    if (target && (prop.status === "accepted" || prop.status === "signed")) {
      target.acceptedProposals += 1;
    }
  }

  for (const inv of params.invoices) {
    const paid = Number(inv.amount_paid || (inv.status === "paid" ? inv.total || 0 : 0));
    if (paid <= 0) continue;
    const currency = (inv.currency || "USD").toUpperCase();
    const linkedLeadId = inv.proposal_id ? proposalLeadId.get(inv.proposal_id) : undefined;
    const emailKey = inv.client_email?.trim().toLowerCase() || "";
    const matchedKey =
      (linkedLeadId && leadKeyById.get(linkedLeadId)) ||
      (emailKey && leadKeyByEmail.get(emailKey));
    const target = matchedKey ? buckets.get(matchedKey) : ensureBucket("Direct", "—").bucket;
    if (target) {
      target.paidRevenueByCurrency[currency] = (target.paidRevenueByCurrency[currency] || 0) + paid;
    }
  }

  return Array.from(buckets.values())
    .map((b) => ({
      ...b,
      conversionRate: b.leads > 0 ? Math.round(((b.wonLeads || b.acceptedProposals) / b.leads) * 1000) / 10 : 0,
    }))
    .sort((a, b) => {
      const aRev = Object.values(a.paidRevenueByCurrency).reduce((s, v) => s + v, 0);
      const bRev = Object.values(b.paidRevenueByCurrency).reduce((s, v) => s + v, 0);
      if (bRev !== aRev) return bRev - aRev;
      if (b.wonLeads !== a.wonLeads) return b.wonLeads - a.wonLeads;
      return b.leads - a.leads;
    });
}

function formatLegacySource(source: string): string {
  const s = source.toLowerCase();
  if (s.includes("whatsapp")) return "WhatsApp";
  if (s.includes("meta") || s.includes("facebook") || s.includes("instagram")) return "Meta Social";
  if (s.includes("google")) return "Google Search";
  if (s.includes("booking")) return "Website Booking";
  if (s.includes("quote")) return "Quote Modal";
  if (s.includes("consultation")) return "Quick Consultation";
  if (s.includes("referral")) return "Referral";
  return "Direct";
}

export function formatCurrencyTotals(map: Record<string, number>): string {
  const entries = Object.entries(map).filter(([, amount]) => amount > 0);
  if (entries.length === 0) return "$0";
  return entries
    .map(([cur, amount]) => {
      const sym = cur === "PKR" ? "PKR " : cur === "USDT" ? "USDT " : cur === "EUR" ? "€" : cur === "GBP" ? "£" : "$";
      return `${sym}${Math.round(amount).toLocaleString("en-US")}`;
    })
    .join(" · ");
}

export interface ExecutiveDigestSummary {
  period: "daily" | "weekly";
  windowLabel: string;
  sinceIso: string;
  visitors: number;
  pageViews: number;
  newLeads: number;
  bookings: number;
  acceptedProposals: number;
  collectedRevenueByCurrency: Record<string, number>;
  pendingRevenueByCurrency: Record<string, number>;
  topChannels: { channel: string; leads: number; campaign: string; revenueText: string }[];
  emailSubject: string;
  emailText: string;
  emailHtml: string;
  whatsappBody: string;
}

export function buildExecutiveDigest(params: {
  period: "daily" | "weekly";
  events: { event: string; session_id?: string | null; created_at: string }[];
  leads: AttributionLeadRow[];
  bookings: { id: string; created_at: string }[];
  proposals: AttributionProposalRow[];
  invoices: AttributionInvoiceRow[];
  nowMs?: number;
}): ExecutiveDigestSummary {
  const nowMs = params.nowMs ?? Date.now();
  const windowHours = params.period === "weekly" ? 24 * 7 : 24;
  const sinceMs = nowMs - windowHours * 3_600_000;
  const sinceIso = new Date(sinceMs).toISOString();
  const inWindow = (iso?: string | null) => {
    if (!iso) return false;
    const t = Date.parse(iso);
    return Number.isFinite(t) && t >= sinceMs && t <= nowMs + 60_000;
  };

  const uniqueSessions = new Set<string>();
  let pageViews = 0;
  for (const ev of params.events) {
    if (!inWindow(ev.created_at)) continue;
    if (ev.event === "page_view") {
      pageViews += 1;
      if (ev.session_id) uniqueSessions.add(ev.session_id);
    }
  }

  const periodLeads = params.leads.filter((l) => inWindow(l.created_at));
  const periodBookings = params.bookings.filter((b) => inWindow(b.created_at));
  const periodAccepted = params.proposals.filter(
    (p) => (p.status === "accepted" || p.status === "signed") && inWindow(p.created_at),
  );

  const collectedRevenueByCurrency: Record<string, number> = {};
  const pendingRevenueByCurrency: Record<string, number> = {};

  for (const inv of params.invoices) {
    const currency = (inv.currency || "USD").toUpperCase();
    const total = Math.max(0, Number(inv.total || 0));
    const paid = Math.max(0, Number(inv.amount_paid || (inv.status === "paid" ? total : 0)));
    if (paid > 0 && inWindow(inv.paid_at || inv.created_at)) {
      collectedRevenueByCurrency[currency] = (collectedRevenueByCurrency[currency] || 0) + paid;
    }
    if (inv.status !== "paid" && inv.status !== "cancelled" && total > paid) {
      pendingRevenueByCurrency[currency] = (pendingRevenueByCurrency[currency] || 0) + (total - paid);
    }
  }

  const breakdown = buildAttributionBreakdown({
    leads: periodLeads.length > 0 ? periodLeads : params.leads,
    proposals: params.proposals,
    invoices: params.invoices,
  });

  const topChannels = breakdown.slice(0, 5).map((b) => ({
    channel: b.channel,
    campaign: b.campaign,
    leads: b.leads,
    revenueText: formatCurrencyTotals(b.paidRevenueByCurrency),
  }));

  const collectedText = formatCurrencyTotals(collectedRevenueByCurrency);
  const pendingText = formatCurrencyTotals(pendingRevenueByCurrency);
  const windowLabel = params.period === "weekly" ? "Last 7 Days" : "Last 24 Hours";
  const periodTitle = params.period === "weekly" ? "Weekly" : "Daily";

  const emailSubject = `AYMO ${periodTitle} Executive Digest — ${periodLeads.length} Leads · ${collectedText} Collected`;

  const channelLines = topChannels.length
    ? topChannels.map((c) => `• ${c.channel}${c.campaign !== "—" ? ` (${c.campaign})` : ""}: ${c.leads} leads · ${c.revenueText}`).join("\n")
    : "• No attributed leads recorded yet.";

  const emailText =
    `AYMO DIGITAL — ${periodTitle} Executive Revenue Digest (${windowLabel})\n\n` +
    `Visitors: ${uniqueSessions.size} (${pageViews} page views)\n` +
    `New Leads: ${periodLeads.length}\n` +
    `Bookings: ${periodBookings.length}\n` +
    `Accepted Proposals: ${periodAccepted.length}\n` +
    `Collected Revenue: ${collectedText}\n` +
    `Pending Receivables: ${pendingText}\n\n` +
    `Top Attribution Sources:\n${channelLines}\n\n` +
    `Open Automations & Attribution: https://www.aymo.digital/admin/automations`;

  const kpiCell = (label: string, value: string) =>
    `<td style="padding:12px;border:1px solid #e5e0d8;border-radius:10px;background:#ffffff;text-align:left;"><div style="font-size:11px;text-transform:uppercase;letter-spacing:.06em;color:#6f5f55;">${escapeEmailHtml(label)}</div><div style="font-size:18px;font-weight:700;color:#261a14;margin-top:4px;">${escapeEmailHtml(value)}</div></td>`;

  const channelRowsHtml = topChannels.length
    ? topChannels
        .map(
          (c) =>
            `<tr><td style="padding:8px 6px;border-bottom:1px solid #eee7de;font-size:13px;color:#261a14;"><strong>${escapeEmailHtml(c.channel)}</strong>${c.campaign !== "—" ? `<br/><span style="font-size:11px;color:#6f5f55;">${escapeEmailHtml(c.campaign)}</span>` : ""}</td><td style="padding:8px 6px;border-bottom:1px solid #eee7de;font-size:13px;text-align:right;color:#261a14;">${c.leads}</td><td style="padding:8px 6px;border-bottom:1px solid #eee7de;font-size:13px;text-align:right;color:#261a14;font-weight:600;">${escapeEmailHtml(c.revenueText)}</td></tr>`,
        )
        .join("")
    : `<tr><td colspan="3" style="padding:10px 6px;font-size:13px;color:#6f5f55;">No attributed leads yet in this window.</td></tr>`;

  const emailHtml =
    `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:24px;border:1px solid #e5e0d8;border-radius:16px;background:#faf8f5;color:#261a14;">` +
    `<p style="margin:0 0 4px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#6366f1;">Executive Revenue Digest · ${escapeEmailHtml(windowLabel)}</p>` +
    `<h2 style="margin:0 0 18px;font-size:21px;">AYMO DIGITAL ${escapeEmailHtml(periodTitle)} Summary</h2>` +
    `<table style="width:100%;border-collapse:separate;border-spacing:8px;margin:0 -8px 16px;">` +
    `<tr>${kpiCell("Visitors", `${uniqueSessions.size}`)}${kpiCell("New Leads", `${periodLeads.length}`)}${kpiCell("Bookings", `${periodBookings.length}`)}</tr>` +
    `<tr>${kpiCell("Proposals Signed", `${periodAccepted.length}`)}${kpiCell("Collected", collectedText)}${kpiCell("Pending", pendingText)}</tr>` +
    `</table>` +
    `<h3 style="margin:8px 0 8px;font-size:14px;">Top Traffic Sources</h3>` +
    `<table style="width:100%;border-collapse:collapse;background:#ffffff;border:1px solid #e5e0d8;border-radius:10px;overflow:hidden;margin-bottom:20px;">` +
    `<thead><tr style="background:#f3ede4;"><th style="padding:8px 6px;text-align:left;font-size:11px;text-transform:uppercase;color:#5c4d44;">Source</th><th style="padding:8px 6px;text-align:right;font-size:11px;text-transform:uppercase;color:#5c4d44;">Leads</th><th style="padding:8px 6px;text-align:right;font-size:11px;text-transform:uppercase;color:#5c4d44;">Revenue</th></tr></thead>` +
    `<tbody>${channelRowsHtml}</tbody></table>` +
    `<a href="https://www.aymo.digital/admin/automations" style="display:inline-block;padding:10px 18px;border-radius:10px;background:#261a14;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;">Open Attribution Dashboard</a>` +
    `</div>`;

  const topSrcLine = topChannels[0]
    ? `Top Source: ${topChannels[0].channel} (${topChannels[0].leads} leads)`
    : "Top Source: Direct";

  const whatsappBody = [
    `📊 AYMO ${periodTitle} Digest (${windowLabel})`,
    `Visitors: ${uniqueSessions.size} | Views: ${pageViews}`,
    `Leads: ${periodLeads.length} | Bookings: ${periodBookings.length}`,
    `Signed Proposals: ${periodAccepted.length}`,
    `Collected: ${collectedText}`,
    `Pending: ${pendingText}`,
    topSrcLine,
  ].join("\n");

  return {
    period: params.period,
    windowLabel,
    sinceIso,
    visitors: uniqueSessions.size,
    pageViews,
    newLeads: periodLeads.length,
    bookings: periodBookings.length,
    acceptedProposals: periodAccepted.length,
    collectedRevenueByCurrency,
    pendingRevenueByCurrency,
    topChannels,
    emailSubject,
    emailText,
    emailHtml,
    whatsappBody,
  };
}
