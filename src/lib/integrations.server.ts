import { decryptSecret, encryptSecret } from "./backup-crypto.server.ts";
import { getSecuritySecret } from "./admin-security-crypto.server.ts";
import { INTEGRATION_FIELD_CATALOG, type IntegrationFieldDef } from "./integrations-catalog.ts";
import { classifyDbError } from "./db-errors.ts";
import {
  sanitizeAttribution,
  summarizeAttributionLabel,
  type AttributionData,
} from "./drip-attribution.ts";
import {
  getSupabaseServerConfigIssue,
  isSupabaseServerReady,
} from "../integrations/supabase/server-env.ts";

const ALLOWED_KEYS = new Set<string>(INTEGRATION_FIELD_CATALOG.map((f) => f.key));

export function normalizeWhatsAppNumber(raw: string, defaultCountryCode = "92"): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("00")) return digits.slice(2);
  if (digits.startsWith("0")) {
    const cc = defaultCountryCode.replace(/\D/g, "") || "92";
    return `${cc}${digits.slice(1)}`;
  }
  return digits;
}

export function maskSecretHint(value: string, isSecret: boolean): string {
  const trimmed = value.trim();
  if (!trimmed) return "";
  if (!isSecret) return trimmed.slice(0, 64);
  if (trimmed.length <= 6) return "••••••";
  return `••••••${trimmed.slice(-4)}`;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getDb(): Promise<any | null> {
  if (!isSupabaseServerReady() || getSupabaseServerConfigIssue()) {
    return null;
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
  return supabaseAdmin;
}

export async function getIntegrationValue(key: IntegrationFieldDef["key"]): Promise<string> {
  const db = await getDb();
  if (db) {
    try {
      const { data, error } = await db
        .from("integration_credentials")
        .select("secret_enc, enabled")
        .eq("key", key)
        .maybeSingle();
      if (!error && data?.enabled && data.secret_enc) {
        const decrypted = decryptSecret(String(data.secret_enc), getSecuritySecret()).toString("utf8").trim();
        if (decrypted) return decrypted;
      }
    } catch {
      // Fallback safely to process.env if DB row missing or encryption key changed
    }
  }
  return process.env[key]?.trim() || "";
}

export async function saveIntegrationValue(params: {
  key: IntegrationFieldDef["key"];
  value: string;
  userId: string;
}): Promise<{ ok: true; maskedHint: string } | { ok: false; error: string }> {
  if (!ALLOWED_KEYS.has(params.key)) {
    return { ok: false, error: "Unsupported integration key." };
  }
  const def = INTEGRATION_FIELD_CATALOG.find((f) => f.key === params.key)!;
  const clean = params.value.trim();
  if (!clean) {
    return { ok: false, error: `Enter a value for ${def.label}.` };
  }
  const db = await getDb();
  if (!db) {
    return { ok: false, error: "Supabase service credentials are not configured." };
  }
  const secretEnc = encryptSecret(clean, getSecuritySecret());
  const maskedHint = maskSecretHint(clean, def.isSecret);
  const { error } = await db.from("integration_credentials").upsert({
    key: params.key,
    category: def.category,
    label: def.label,
    secret_enc: secretEnc,
    masked_hint: maskedHint,
    is_secret: def.isSecret,
    enabled: true,
    updated_by: params.userId,
    updated_at: new Date().toISOString(),
  });
  if (error) {
    return { ok: false, error: error.message };
  }
  return { ok: true, maskedHint };
}

export async function deleteIntegrationValue(key: IntegrationFieldDef["key"]): Promise<{ ok: boolean; error?: string }> {
  const db = await getDb();
  if (!db) return { ok: false, error: "Database not configured." };
  const { error } = await db.from("integration_credentials").delete().eq("key", key);
  return error ? { ok: false, error: error.message } : { ok: true };
}

export async function getIntegrationsStatusList() {
  const db = await getDb();
  let dbReady = true;
  let dbError: string | null = null;
  const dbMap = new Map<string, { masked_hint: string; updated_at: string; enabled: boolean }>();

  if (!db) {
    dbReady = false;
    dbError = getSupabaseServerConfigIssue() || "SUPABASE_URL / SUPABASE_SECRET_KEY not configured";
  } else {
    const { data, error } = await db
      .from("integration_credentials")
      .select("key, masked_hint, updated_at, enabled");
    if (error) {
      dbReady = false;
      dbError = error.message;
    } else if (Array.isArray(data)) {
      for (const row of data) {
        dbMap.set(String(row.key), {
          masked_hint: String(row.masked_hint || ""),
          updated_at: String(row.updated_at || ""),
          enabled: Boolean(row.enabled),
        });
      }
    }
  }

  const items = INTEGRATION_FIELD_CATALOG.map((def) => {
    const dbRow = dbMap.get(def.key);
    const envVal = process.env[def.key]?.trim() || "";
    const source: "db" | "env" | "none" = dbRow?.enabled
      ? "db"
      : envVal
        ? "env"
        : "none";
    return {
      ...def,
      configured: source !== "none",
      source,
      maskedHint: dbRow?.enabled
        ? dbRow.masked_hint
        : envVal
          ? maskSecretHint(envVal, def.isSecret)
          : "",
      updatedAt: dbRow?.updated_at || null,
    };
  });

  const dbIssue = dbReady ? "none" : classifyDbError(dbError);
  return { dbReady, dbIssue, dbError, items };
}

async function logAutomation(params: {
  clientId?: string | null | undefined;
  eventType: string;
  channel: "email" | "whatsapp";
  recipient: string;
  status: "sent" | "failed" | "skipped";
  subject?: string | undefined;
  errorMessage?: string | undefined;
  providerMessageId?: string | undefined;
}) {
  try {
    const db = await getDb();
    if (!db) return;
    await db.from("automation_logs").insert({
      client_id: params.clientId ?? null,
      event_type: params.eventType,
      channel: params.channel,
      recipient: params.recipient,
      status: params.status,
      subject: params.subject ?? null,
      error_message: params.errorMessage ?? null,
      provider_message_id: params.providerMessageId ?? null,
    });
  } catch {
    // Non-blocking audit log insert
  }
}

export async function loadRecentAutomationLogs(limit = 30) {
  const db = await getDb();
  if (!db) return [];
  const { data, error } = await db
    .from("automation_logs")
    .select("id, client_id, event_type, channel, recipient, status, subject, error_message, provider_message_id, created_at")
    .order("created_at", { ascending: false })
    .limit(limit);
  return error || !Array.isArray(data) ? [] : data;
}

export async function sendUnifiedEmail(params: {
  to: string;
  subject: string;
  html: string;
  text?: string | undefined;
  replyTo?: string | undefined;
  eventType?: string | undefined;
  clientId?: string | null | undefined;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const apiKey = await getIntegrationValue("RESEND_API_KEY");
  if (!apiKey) {
    await logAutomation({
      clientId: params.clientId,
      eventType: params.eventType || "email",
      channel: "email",
      recipient: params.to,
      status: "skipped",
      subject: params.subject,
      errorMessage: "RESEND_API_KEY not configured",
    });
    return { ok: false, error: "Resend API Key is not configured yet in /admin/integrations." };
  }
  const from = (await getIntegrationValue("EMAIL_FROM")) || "AYMO DIGITAL <no-reply@aymo.digital>";

  try {
    const resp = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [params.to],
        subject: params.subject,
        html: params.html,
        ...(params.text ? { text: params.text } : {}),
        ...(params.replyTo && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(params.replyTo.trim())
          ? { reply_to: params.replyTo.trim() }
          : {}),
      }),
    });
    const json = (await resp.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!resp.ok) {
      const msg = json.message || `Resend returned HTTP ${resp.status}`;
      await logAutomation({
        clientId: params.clientId,
        eventType: params.eventType || "email",
        channel: "email",
        recipient: params.to,
        status: "failed",
        subject: params.subject,
        errorMessage: msg,
      });
      return { ok: false, error: msg };
    }
    await logAutomation({
      clientId: params.clientId,
      eventType: params.eventType || "email",
      channel: "email",
      recipient: params.to,
      status: "sent",
      subject: params.subject,
      providerMessageId: json.id,
    });
    return { ok: true, id: json.id || "sent" };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Email send failed";
    await logAutomation({
      clientId: params.clientId,
      eventType: params.eventType || "email",
      channel: "email",
      recipient: params.to,
      status: "failed",
      subject: params.subject,
      errorMessage: msg,
    });
    return { ok: false, error: msg };
  }
}

export async function sendWhatsAppMessage(params: {
  to: string;
  body: string;
  eventType?: string | undefined;
  clientId?: string | null | undefined;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const [token, phoneNumberId, defaultCC] = await Promise.all([
    getIntegrationValue("WHATSAPP_ACCESS_TOKEN"),
    getIntegrationValue("WHATSAPP_PHONE_NUMBER_ID"),
    getIntegrationValue("WHATSAPP_DEFAULT_COUNTRY_CODE"),
  ]);
  const normalized = normalizeWhatsAppNumber(params.to, defaultCC || "92");

  if (!token || !phoneNumberId) {
    await logAutomation({
      clientId: params.clientId,
      eventType: params.eventType || "whatsapp",
      channel: "whatsapp",
      recipient: normalized || params.to,
      status: "skipped",
      errorMessage: "Meta WhatsApp credentials not configured",
    });
    return {
      ok: false,
      error: "Add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID inside /admin/integrations first.",
    };
  }

  if (!normalized || normalized.length < 10) {
    return { ok: false, error: "Invalid WhatsApp recipient phone number." };
  }

  try {
    const resp = await fetch(
      `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "content-type": "application/json",
        },
        body: JSON.stringify({
          messaging_product: "whatsapp",
          to: normalized,
          type: "text",
          text: { body: params.body },
        }),
      },
    );
    const json = (await resp.json().catch(() => ({}))) as {
      messages?: { id?: string }[];
      error?: { message?: string };
    };
    if (!resp.ok) {
      const msg = json.error?.message || `Meta WhatsApp API returned HTTP ${resp.status}`;
      await logAutomation({
        clientId: params.clientId,
        eventType: params.eventType || "whatsapp",
        channel: "whatsapp",
        recipient: normalized,
        status: "failed",
        errorMessage: msg,
      });
      return { ok: false, error: msg };
    }
    const msgId = json.messages?.[0]?.id || "sent";
    await logAutomation({
      clientId: params.clientId,
      eventType: params.eventType || "whatsapp",
      channel: "whatsapp",
      recipient: normalized,
      status: "sent",
      providerMessageId: msgId,
    });
    return { ok: true, id: msgId };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "WhatsApp request failed";
    await logAutomation({
      clientId: params.clientId,
      eventType: params.eventType || "whatsapp",
      channel: "whatsapp",
      recipient: normalized,
      status: "failed",
      errorMessage: msg,
    });
    return { ok: false, error: msg };
  }
}

export async function triggerClientLifecycleNotification(params: {
  clientId?: string | null | undefined;
  clientName: string;
  clientEmail?: string | null | undefined;
  clientPhone?: string | null | undefined;
  event: "new_client" | "project_started" | "invoice_issued" | "milestone_ready" | "contract_signed";
  projectTitle?: string | undefined;
  extraNote?: string | undefined;
}) {
  const safeName = params.clientName.trim() || "Client";
  const portalUrl = "https://aymo.digital/clients";

  const copyMap: Record<typeof params.event, { subject: string; message: string }> = {
    new_client: {
      subject: `Welcome to AYMO DIGITAL — Your Client Portal Is Ready`,
      message: `Hi ${safeName}, welcome to AYMO DIGITAL! Your project workspace is now active. Sign in anytime to track progress, documents, and messages: ${portalUrl}${params.extraNote ? `\n\n${params.extraNote}` : ""}`,
    },
    project_started: {
      subject: `Project Started: ${params.projectTitle || "Your AYMO Project"}`,
      message: `Hi ${safeName}, great news! Work has officially started on ${params.projectTitle || "your project"}. Track live milestones and communicate directly with our team here: ${portalUrl}${params.extraNote ? `\n\n${params.extraNote}` : ""}`,
    },
    invoice_issued: {
      subject: `New Invoice Issued — AYMO DIGITAL`,
      message: `Hi ${safeName}, a new invoice has been posted to your AYMO DIGITAL portal. Review details and payment instructions here: ${portalUrl}/billing${params.extraNote ? `\n\n${params.extraNote}` : ""}`,
    },
    milestone_ready: {
      subject: `Milestone Ready for Your Review — AYMO DIGITAL`,
      message: `Hi ${safeName}, a milestone on ${params.projectTitle || "your project"} is ready for review & approval. Open your portal: ${portalUrl}/projects`,
    },
    contract_signed: {
      subject: `Agreement Signed & Recorded — AYMO DIGITAL`,
      message: `Hi ${safeName}, thank you! Your signed agreement has been permanently recorded in your AYMO DIGITAL vault.${params.extraNote ? ` Reference: ${params.extraNote}` : ""}`,
    },
  };

  const copy = copyMap[params.event];
  const results: {
    email?: { ok: boolean; error?: string };
    whatsapp?: { ok: boolean; error?: string };
  } = {};

  if (params.clientEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(params.clientEmail.trim())) {
    const escapedText = copy.message.replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/\n/g, "<br/>");
    results.email = await sendUnifiedEmail({
      to: params.clientEmail.trim(),
      subject: copy.subject,
      text: copy.message,
      html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e5e0d8;border-radius:16px;background:#faf8f5;color:#261a14;"><h2 style="margin:0 0 12px;font-size:18px;">${copy.subject}</h2><p style="margin:0 0 20px;font-size:14px;line-height:1.6;">${escapedText}</p><a href="${portalUrl}" style="display:inline-block;padding:10px 18px;border-radius:10px;background:#261a14;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;">Open Client Portal</a></div>`,
      eventType: params.event,
      clientId: params.clientId,
    });
  }

  if (params.clientPhone && params.clientPhone.replace(/\D/g, "").length >= 9) {
    results.whatsapp = await sendWhatsAppMessage({
      to: params.clientPhone,
      body: copy.message,
      eventType: params.event,
      clientId: params.clientId,
    });
  }

  return results;
}

export type InboundLeadSource =
  | "contact"
  | "booking"
  | "quote"
  | "consultation_widget"
  | "custom_quote_modal";

export interface InboundLeadInput {
  source: InboundLeadSource;
  name: string;
  email: string;
  phone?: string | undefined;
  company?: string | undefined;
  service?: string | undefined;
  budget?: string | undefined;
  timeline?: string | undefined;
  details?: string | undefined;
  attribution?: AttributionData | undefined;
}

const LEAD_SOURCE_LABELS: Record<InboundLeadSource, string> = {
  contact: "Contact Form",
  booking: "Booking Request",
  quote: "Quote Request",
  consultation_widget: "Quick Consultation",
  custom_quote_modal: "Custom Quote Modal",
};

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Pure builder for admin email/WhatsApp lead alerts and client auto-reply email.
 * All user-supplied values are HTML-escaped before interpolation.
 */
export function buildInboundLeadMessages(input: InboundLeadInput) {
  const sourceLabel = LEAD_SOURCE_LABELS[input.source] || "Website Lead";
  const safeName = input.name.trim() || "Website Visitor";
  const safeEmail = input.email.trim().toLowerCase();
  const safePhone = input.phone?.trim() || "";
  const safeCompany = input.company?.trim() || "";
  const safeService = input.service?.trim() || "General Inquiry";
  const safeBudget = input.budget?.trim() || "";
  const safeTimeline = input.timeline?.trim() || "";
  const safeDetails = input.details?.trim() || "";

  const adminSubject = `New ${sourceLabel}: ${safeName} — ${safeService}`.slice(0, 180);

  const cleanAttr = sanitizeAttribution(input.attribution);
  const attrLabel = cleanAttr ? summarizeAttributionLabel(cleanAttr) : "";

  const summaryLines = [
    `Source: ${sourceLabel}`,
    attrLabel ? `Traffic Source: ${attrLabel}` : "",
    cleanAttr?.landing_page ? `Landing Page: ${cleanAttr.landing_page}` : "",
    `Name: ${safeName}`,
    `Email: ${safeEmail}`,
    safePhone ? `Phone: ${safePhone}` : "",
    safeCompany ? `Company: ${safeCompany}` : "",
    `Service: ${safeService}`,
    safeBudget ? `Budget: ${safeBudget}` : "",
    safeTimeline ? `Timeline: ${safeTimeline}` : "",
    safeDetails ? `Details:\n${safeDetails}` : "",
  ].filter(Boolean);

  const adminText = `New inbound lead on AYMO DIGITAL\n\n${summaryLines.join("\n")}\n\nOpen Admin CRM: https://www.aymo.digital/admin/crm`;

  const rowHtml = (label: string, value: string) =>
    `<tr><td style="padding:6px 10px 6px 0;font-size:13px;font-weight:700;color:#5c4d44;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</td><td style="padding:6px 0;font-size:13px;color:#261a14;line-height:1.5;">${escapeHtml(value).replace(/\n/g, "<br/>")}</td></tr>`;

  const adminHtml =
    `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e5e0d8;border-radius:16px;background:#faf8f5;color:#261a14;">` +
    `<p style="margin:0 0 6px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#6366f1;">${escapeHtml(sourceLabel)}</p>` +
    `<h2 style="margin:0 0 16px;font-size:20px;">New Lead: ${escapeHtml(safeName)}</h2>` +
    `<table style="width:100%;border-collapse:collapse;margin-bottom:18px;">` +
    (attrLabel ? rowHtml("Traffic Source", attrLabel) : "") +
    (cleanAttr?.landing_page ? rowHtml("Landing Page", cleanAttr.landing_page) : "") +
    rowHtml("Email", safeEmail) +
    (safePhone ? rowHtml("Phone", safePhone) : "") +
    (safeCompany ? rowHtml("Company", safeCompany) : "") +
    rowHtml("Service", safeService) +
    (safeBudget ? rowHtml("Budget", safeBudget) : "") +
    (safeTimeline ? rowHtml("Timeline", safeTimeline) : "") +
    (safeDetails ? rowHtml("Details", safeDetails) : "") +
    `</table>` +
    `<a href="https://www.aymo.digital/admin/crm" style="display:inline-block;padding:10px 18px;border-radius:10px;background:#261a14;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;">Open in Admin CRM</a>` +
    `</div>`;

  const whatsappBody = [
    `🔔 New ${sourceLabel}`,
    attrLabel ? `Channel: ${attrLabel}` : "",
    `Name: ${safeName}`,
    `Service: ${safeService}`,
    safePhone ? `Phone: ${safePhone}` : "",
    safeBudget ? `Budget: ${safeBudget}` : "",
    `Email: ${safeEmail}`,
  ]
    .filter(Boolean)
    .join("\n");

  const firstName = safeName.split(/\s+/)[0] || safeName;
  const replySubject =
    input.source === "booking"
      ? "Booking Request Received — AYMO DIGITAL"
      : input.source === "quote" || input.source === "custom_quote_modal"
        ? "Quote Request Received — AYMO DIGITAL"
        : "We Received Your Message — AYMO DIGITAL";

  const replyText =
    `Hi ${firstName},\n\n` +
    `Thank you for reaching out to AYMO DIGITAL regarding ${safeService}. ` +
    `Our team has received your ${sourceLabel.toLowerCase()} and will respond within 1 working day.\n\n` +
    `Warm regards,\nAYMO DIGITAL Team\nhttps://www.aymo.digital`;

  const replyHtml =
    `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e5e0d8;border-radius:16px;background:#faf8f5;color:#261a14;">` +
    `<h2 style="margin:0 0 12px;font-size:19px;">Thanks for reaching out, ${escapeHtml(firstName)}.</h2>` +
    `<p style="margin:0 0 14px;font-size:14px;line-height:1.65;">We received your <strong>${escapeHtml(sourceLabel.toLowerCase())}</strong> regarding <strong>${escapeHtml(safeService)}</strong>. Our team typically replies within 1 working day with clear next steps.</p>` +
    `<p style="margin:0 0 20px;font-size:13px;line-height:1.6;color:#5c4d44;">If your project is urgent, simply reply to this email or visit our website.</p>` +
    `<a href="https://www.aymo.digital/work" style="display:inline-block;padding:10px 18px;border-radius:10px;background:#261a14;color:#ffffff;text-decoration:none;font-size:13px;font-weight:600;">Explore Our Work</a>` +
    `</div>`;

  return {
    adminSubject,
    adminText,
    adminHtml,
    whatsappBody,
    replySubject,
    replyText,
    replyHtml,
  };
}

const DEFAULT_ADMIN_ALERT_EMAIL = "aymo.digital2801@gmail.com";

/**
 * Sends instant admin email + WhatsApp alerts and a client auto-reply email
 * whenever a visitor submits a contact, booking, consultation, or quote form.
 * Non-throwing: missing integrations are logged cleanly without failing form submission.
 */
export async function triggerInboundLeadNotification(input: InboundLeadInput): Promise<{
  adminEmail: "sent" | "skipped" | "failed";
  adminWhatsApp: "sent" | "skipped" | "failed";
  clientAutoReply: "sent" | "skipped" | "failed";
}> {
  const msgs = buildInboundLeadMessages(input);
  const [adminEmailTarget, adminWaNumber] = await Promise.all([
    getIntegrationValue("ADMIN_ALERT_EMAIL"),
    getIntegrationValue("WHATSAPP_ADMIN_NOTIFY_NUMBER"),
  ]);

  const recipientEmail =
    adminEmailTarget && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmailTarget)
      ? adminEmailTarget
      : DEFAULT_ADMIN_ALERT_EMAIL;

  const eventType = `lead_${input.source}`;
  const tasks = [
    sendUnifiedEmail({
      to: recipientEmail,
      replyTo: input.email,
      subject: msgs.adminSubject,
      text: msgs.adminText,
      html: msgs.adminHtml,
      eventType: `${eventType}_admin_alert`,
    }),
    adminWaNumber && adminWaNumber.replace(/\D/g, "").length >= 9
      ? sendWhatsAppMessage({
          to: adminWaNumber,
          body: msgs.whatsappBody,
          eventType: `${eventType}_admin_whatsapp`,
        })
      : Promise.resolve(null),
    input.email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())
      ? sendUnifiedEmail({
          to: input.email.trim().toLowerCase(),
          subject: msgs.replySubject,
          text: msgs.replyText,
          html: msgs.replyHtml,
          eventType: `${eventType}_auto_reply`,
        })
      : Promise.resolve(null),
  ] as const;

  const [adminEmailRes, adminWaRes, replyRes] = await Promise.allSettled(tasks);

  const classify = (
    res: PromiseSettledResult<{ ok: true; id: string } | { ok: false; error: string } | null>,
  ): "sent" | "skipped" | "failed" => {
    if (res.status === "rejected") return "failed";
    if (res.value === null) return "skipped";
    if (res.value.ok) return "sent";
    return res.value.error.toLowerCase().includes("not configured") ||
      res.value.error.toLowerCase().includes("inside /admin/integrations")
      ? "skipped"
      : "failed";
  };

  // Fire-and-forget native Web Push to Admin devices (zero API cost)
  void import("./web-push.server.ts")
    .then(({ sendPushToRole }) =>
      sendPushToRole({
        roles: ["admin"],
        kind: input.source === "booking" ? "booking" : "new_lead",
        title: msgs.adminSubject.slice(0, 80),
        body: `${input.name.trim() || "Visitor"} · ${input.service?.trim() || "Inquiry"}${input.budget ? ` (${input.budget})` : ""}`,
        url: "/admin/crm",
        tag: `lead-${input.source}-${Date.now()}`,
        requireInteraction: true,
      }),
    )
    .catch(() => {});

  return {
    adminEmail: classify(adminEmailRes),
    adminWhatsApp: classify(adminWaRes),
    clientAutoReply: classify(replyRes),
  };
}

