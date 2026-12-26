import { decryptSecret, encryptSecret } from "./backup-crypto.server.ts";
import { getSecuritySecret } from "./admin-security-crypto.server.ts";
import {
  DEFAULT_DRIP_CONFIG,
  buildAttributionBreakdown,
  buildDripSentMarker,
  buildExecutiveDigest,
  escapeEmailHtml,
  isLeadEligibleForDripStep,
  normalizeDripConfig,
  renderDripTemplate,
  type AttributionBucket,
  type DripEngineConfig,
  type ExecutiveDigestSummary,
  type LeadDripCandidate,
} from "./drip-attribution.ts";
import {
  getIntegrationValue,
  sendUnifiedEmail,
  sendWhatsAppMessage,
} from "./integrations.server.ts";
import {
  getSupabaseServerConfigIssue,
  isSupabaseServerReady,
} from "../integrations/supabase/server-env.ts";

const CONFIG_KEY = "DRIP_CONFIG_JSON";
const DEFAULT_ADMIN_ALERT_EMAIL = "aymo.digital2801@gmail.com";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getDb(): Promise<any | null> {
  if (!isSupabaseServerReady() || getSupabaseServerConfigIssue()) {
    return null;
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
  return supabaseAdmin;
}

export async function loadDripConfig(): Promise<{
  config: DripEngineConfig;
  dbReady: boolean;
  dbError: string | null;
}> {
  const db = await getDb();
  if (!db) {
    return {
      config: DEFAULT_DRIP_CONFIG,
      dbReady: false,
      dbError: getSupabaseServerConfigIssue() || "Supabase server credentials are not configured.",
    };
  }

  try {
    const { data, error } = await db
      .from("integration_credentials")
      .select("secret_enc, enabled, updated_at")
      .eq("key", CONFIG_KEY)
      .maybeSingle();

    if (error) {
      return { config: DEFAULT_DRIP_CONFIG, dbReady: false, dbError: error.message };
    }
    if (!data?.enabled || !data.secret_enc) {
      return { config: DEFAULT_DRIP_CONFIG, dbReady: true, dbError: null };
    }

    const raw = decryptSecret(String(data.secret_enc), getSecuritySecret()).toString("utf8");
    const parsed = JSON.parse(raw) as unknown;
    const config = normalizeDripConfig(parsed);
    config.updatedAt = data.updated_at ? String(data.updated_at) : config.updatedAt;
    return { config, dbReady: true, dbError: null };
  } catch {
    return { config: DEFAULT_DRIP_CONFIG, dbReady: true, dbError: null };
  }
}

export async function saveDripConfig(
  input: unknown,
  userId: string,
): Promise<{ ok: true; config: DripEngineConfig } | { ok: false; error: string }> {
  const db = await getDb();
  if (!db) {
    return { ok: false, error: "Supabase service credentials are not configured." };
  }

  const now = new Date().toISOString();
  const normalized = normalizeDripConfig(input);
  normalized.updatedAt = now;

  const secretEnc = encryptSecret(JSON.stringify(normalized), getSecuritySecret());
  const { error } = await db.from("integration_credentials").upsert({
    key: CONFIG_KEY,
    category: "automation",
    label: "Lead Drip & Executive Digest Config",
    secret_enc: secretEnc,
    masked_hint: `drip:${normalized.enabled ? "on" : "off"}|digest:${normalized.digestEnabled ? normalized.digestFrequency : "off"}`,
    is_secret: true,
    enabled: true,
    updated_by: userId,
    updated_at: now,
  });

  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, config: normalized };
}

function buildFollowUpHtml(subject: string, body: string): string {
  const paragraphs = body
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 14px;font-size:14px;line-height:1.65;color:#261a14;">${escapeEmailHtml(p).replace(/\n/g, "<br/>")}</p>`)
    .join("");
  return (
    `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:540px;margin:0 auto;padding:24px;border:1px solid #e5e0d8;border-radius:16px;background:#faf8f5;color:#261a14;">` +
    `<h2 style="margin:0 0 14px;font-size:18px;color:#261a14;">${escapeEmailHtml(subject)}</h2>` +
    paragraphs +
    `<div style="margin-top:20px;padding-top:16px;border-top:1px solid #e5e0d8;">` +
    `<a href="https://www.aymo.digital/contact?mode=booking" style="display:inline-block;padding:10px 18px;border-radius:10px;background:#261a14;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;">Book a Quick Call</a>` +
    `</div>` +
    `<p style="margin:14px 0 0;font-size:11px;color:#7a6a5f;">AYMO DIGITAL · Reply anytime or opt out by letting us know.</p>` +
    `</div>`
  );
}

export interface DripRunResult {
  ok: boolean;
  dryRun: boolean;
  enabled: boolean;
  eligibleDay2: number;
  eligibleDay7: number;
  sentEmail: number;
  sentWhatsApp: number;
  skipped: number;
  failed: number;
  items: {
    leadId: string;
    name: string;
    email: string;
    step: "day2" | "day7";
    emailStatus: "sent" | "skipped" | "failed" | "preview";
    whatsappStatus: "sent" | "skipped" | "failed" | "preview";
  }[];
  error?: string;
}

export async function runLeadDripSequence(options?: { dryRun?: boolean; force?: boolean }): Promise<DripRunResult> {
  const dryRun = Boolean(options?.dryRun);
  const { config, dbReady, dbError } = await loadDripConfig();
  if (!dbReady) {
    return {
      ok: false,
      dryRun,
      enabled: config.enabled,
      eligibleDay2: 0,
      eligibleDay7: 0,
      sentEmail: 0,
      sentWhatsApp: 0,
      skipped: 0,
      failed: 0,
      items: [],
      error: dbError || "Database not configured",
    };
  }

  if (!config.enabled && !options?.force && !dryRun) {
    return {
      ok: true,
      dryRun,
      enabled: false,
      eligibleDay2: 0,
      eligibleDay7: 0,
      sentEmail: 0,
      sentWhatsApp: 0,
      skipped: 0,
      failed: 0,
      items: [],
    };
  }

  const db = await getDb();
  const sinceIso = new Date(Date.now() - 45 * 24 * 3_600_000).toISOString();
  const { data: leadRows, error } = await db
    .from("leads")
    .select("id, name, email, phone, company, service, stage, notes, created_at")
    .gte("created_at", sinceIso)
    .order("created_at", { ascending: false })
    .limit(200);

  if (error) {
    return {
      ok: false,
      dryRun,
      enabled: config.enabled,
      eligibleDay2: 0,
      eligibleDay7: 0,
      sentEmail: 0,
      sentWhatsApp: 0,
      skipped: 0,
      failed: 0,
      items: [],
      error: error.message,
    };
  }

  const leads: LeadDripCandidate[] = Array.isArray(leadRows) ? leadRows : [];
  const nowMs = Date.now();
  let eligibleDay2 = 0;
  let eligibleDay7 = 0;
  let sentEmail = 0;
  let sentWhatsApp = 0;
  let skipped = 0;
  let failed = 0;
  const items: DripRunResult["items"] = [];

  for (const lead of leads) {
    // Only send the highest due step per run so a lead never receives Day 2 and Day 7 simultaneously
    const day7Check = isLeadEligibleForDripStep(lead, "day7", config.day7, nowMs);
    const day2Check = isLeadEligibleForDripStep(lead, "day2", config.day2, nowMs);

    let chosenStep: "day2" | "day7" | null = null;
    if (day7Check.eligible) {
      eligibleDay7 += 1;
      chosenStep = "day7";
    } else if (day2Check.eligible) {
      eligibleDay2 += 1;
      chosenStep = "day2";
    }

    if (!chosenStep) {
      skipped += 1;
      continue;
    }

    if (dryRun) {
      items.push({
        leadId: lead.id,
        name: lead.name,
        email: lead.email,
        step: chosenStep,
        emailStatus: config[chosenStep].emailEnabled ? "preview" : "skipped",
        whatsappStatus: config[chosenStep].whatsappEnabled && lead.phone ? "preview" : "skipped",
      });
      continue;
    }

    const stepCfg = config[chosenStep];
    const vars = {
      name: lead.name,
      service: lead.service,
      company: lead.company,
    };
    const subject = renderDripTemplate(stepCfg.subject, vars);
    const emailBody = renderDripTemplate(stepCfg.emailBody, vars);
    const whatsappBody = renderDripTemplate(stepCfg.whatsappBody, vars);

    let emailStatus: "sent" | "skipped" | "failed" = "skipped";
    let whatsappStatus: "sent" | "skipped" | "failed" = "skipped";

    if (stepCfg.emailEnabled && lead.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(lead.email.trim())) {
      const res = await sendUnifiedEmail({
        to: lead.email.trim().toLowerCase(),
        subject,
        text: emailBody,
        html: buildFollowUpHtml(subject, emailBody),
        eventType: `drip_${chosenStep}_email`,
      });
      if (res.ok) {
        emailStatus = "sent";
        sentEmail += 1;
      } else if (res.error.toLowerCase().includes("not configured")) {
        emailStatus = "skipped";
      } else {
        emailStatus = "failed";
        failed += 1;
      }
    }

    if (stepCfg.whatsappEnabled && lead.phone && lead.phone.replace(/\D/g, "").length >= 9) {
      const res = await sendWhatsAppMessage({
        to: lead.phone,
        body: whatsappBody,
        eventType: `drip_${chosenStep}_whatsapp`,
      });
      if (res.ok) {
        whatsappStatus = "sent";
        sentWhatsApp += 1;
      } else if (res.error.toLowerCase().includes("not configured") || res.error.toLowerCase().includes("inside /admin/integrations")) {
        whatsappStatus = "skipped";
      } else {
        whatsappStatus = "failed";
        failed += 1;
      }
    }

    // Record deduplication marker inside leads.notes if at least one channel succeeded
    if (emailStatus === "sent" || whatsappStatus === "sent") {
      const marker = buildDripSentMarker(chosenStep, new Date(nowMs).toISOString());
      const updatedNotes = [lead.notes?.trim() || "", marker].filter(Boolean).join("\n");
      await db.from("leads").update({ notes: updatedNotes }).eq("id", lead.id);
    }

    items.push({
      leadId: lead.id,
      name: lead.name,
      email: lead.email,
      step: chosenStep,
      emailStatus,
      whatsappStatus,
    });
  }

  return {
    ok: true,
    dryRun,
    enabled: config.enabled,
    eligibleDay2,
    eligibleDay7,
    sentEmail,
    sentWhatsApp,
    skipped,
    failed,
    items: items.slice(0, 50),
  };
}

export async function loadAttributionAndDigestData(period: "daily" | "weekly"): Promise<{
  ok: boolean;
  dbReady: boolean;
  dbError: string | null;
  attribution: AttributionBucket[];
  digest: ExecutiveDigestSummary | null;
}> {
  const db = await getDb();
  if (!db) {
    return {
      ok: false,
      dbReady: false,
      dbError: getSupabaseServerConfigIssue() || "Supabase server credentials are not configured.",
      attribution: [],
      digest: null,
    };
  }

  const since90Iso = new Date(Date.now() - 90 * 24 * 3_600_000).toISOString();
  const since30Iso = new Date(Date.now() - 30 * 24 * 3_600_000).toISOString();

  const [leadsRes, bookingsRes, proposalsRes, invoicesRes, eventsRes] = await Promise.all([
    db
      .from("leads")
      .select("id, email, stage, value_usd, notes, source, created_at")
      .gte("created_at", since90Iso)
      .order("created_at", { ascending: false })
      .limit(500),
    db
      .from("bookings")
      .select("id, created_at")
      .gte("created_at", since30Iso)
      .limit(300),
    db
      .from("proposals")
      .select("id, lead_id, client_email, status, total, currency, created_at")
      .gte("created_at", since90Iso)
      .limit(300),
    db
      .from("invoices")
      .select("id, proposal_id, client_email, status, total, amount_paid, currency, created_at, paid_at")
      .gte("created_at", since90Iso)
      .limit(400),
    db
      .from("analytics_events")
      .select("event, session_id, created_at")
      .eq("event", "page_view")
      .gte("created_at", since30Iso)
      .limit(1500),
  ]);

  const leads = Array.isArray(leadsRes.data) ? leadsRes.data : [];
  const bookings = Array.isArray(bookingsRes.data) ? bookingsRes.data : [];
  const proposals = Array.isArray(proposalsRes.data) ? proposalsRes.data : [];
  const invoices = Array.isArray(invoicesRes.data) ? invoicesRes.data : [];
  const events = Array.isArray(eventsRes.data) ? eventsRes.data : [];

  const attribution = buildAttributionBreakdown({ leads, proposals, invoices });
  const digest = buildExecutiveDigest({
    period,
    events,
    leads,
    bookings,
    proposals,
    invoices,
  });

  return { ok: true, dbReady: true, dbError: null, attribution, digest };
}

export async function sendExecutiveDigest(
  period: "daily" | "weekly",
  options?: { force?: boolean },
): Promise<{
  ok: boolean;
  period: "daily" | "weekly";
  email: "sent" | "skipped" | "failed";
  whatsapp: "sent" | "skipped" | "failed";
  error?: string;
}> {
  const { config } = await loadDripConfig();
  if (!options?.force && !config.digestEnabled) {
    return { ok: true, period, email: "skipped", whatsapp: "skipped" };
  }
  if (!options?.force) {
    if (config.digestFrequency === "daily" && period === "weekly") {
      return { ok: true, period, email: "skipped", whatsapp: "skipped" };
    }
    if (config.digestFrequency === "weekly" && period === "daily") {
      return { ok: true, period, email: "skipped", whatsapp: "skipped" };
    }
  }

  const data = await loadAttributionAndDigestData(period);
  if (!data.ok || !data.digest) {
    return {
      ok: false,
      period,
      email: "failed",
      whatsapp: "failed",
      error: data.dbError || "Unable to compile digest data",
    };
  }

  const [adminEmailTarget, adminWaNumber] = await Promise.all([
    getIntegrationValue("ADMIN_ALERT_EMAIL"),
    getIntegrationValue("WHATSAPP_ADMIN_NOTIFY_NUMBER"),
  ]);

  const recipientEmail =
    adminEmailTarget && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmailTarget)
      ? adminEmailTarget
      : DEFAULT_ADMIN_ALERT_EMAIL;

  let emailStatus: "sent" | "skipped" | "failed" = "skipped";
  let whatsappStatus: "sent" | "skipped" | "failed" = "skipped";

  if (config.digestEmailEnabled || options?.force) {
    const res = await sendUnifiedEmail({
      to: recipientEmail,
      subject: data.digest.emailSubject,
      text: data.digest.emailText,
      html: data.digest.emailHtml,
      eventType: `executive_digest_${period}_email`,
    });
    emailStatus = res.ok
      ? "sent"
      : res.error.toLowerCase().includes("not configured")
        ? "skipped"
        : "failed";
  }

  if ((config.digestWhatsappEnabled || options?.force) && adminWaNumber && adminWaNumber.replace(/\D/g, "").length >= 9) {
    const res = await sendWhatsAppMessage({
      to: adminWaNumber,
      body: data.digest.whatsappBody,
      eventType: `executive_digest_${period}_whatsapp`,
    });
    whatsappStatus = res.ok
      ? "sent"
      : res.error.toLowerCase().includes("not configured") || res.error.toLowerCase().includes("inside /admin/integrations")
        ? "skipped"
        : "failed";
  }

  return { ok: true, period, email: emailStatus, whatsapp: whatsappStatus };
}
