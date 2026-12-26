import crypto from "node:crypto";
import {
  getIntegrationValue,
  sendUnifiedEmail,
  sendWhatsAppMessage,
  triggerClientLifecycleNotification,
} from "./integrations.server.ts";
import {
  appendBankProofMarker,
  buildInvoiceShareEmailMessages,
  buildReceiptEmailMessages,
  computeInvoiceSettlement,
  formatMoney,
  formatStripeUnitAmount,
  parseBankProofEntries,
  stripBankProofMarkers,
  updateBankProofStatusInNotes,
  type BankProofEntry,
} from "./payments-helpers.ts";
import { sendPushToRole } from "./web-push.server.ts";
import {
  getSupabaseServerConfigIssue,
  isSupabaseServerReady,
} from "../integrations/supabase/server-env.ts";

const DEFAULT_PUBLIC_ORIGIN = "https://www.aymo.digital";
const DEFAULT_ADMIN_ALERT_EMAIL = "aymo.digital2801@gmail.com";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getAdminDb(): Promise<any | null> {
  if (!isSupabaseServerReady() || getSupabaseServerConfigIssue()) {
    return null;
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
  return supabaseAdmin;
}

export async function getPaymentRuntimeConfig(): Promise<{
  stripeEnabled: boolean;
  stripeSecretKey: string;
  stripeWebhookSecret: string;
  bankDetails: string;
}> {
  const [stripeSecretKey, stripeWebhookSecret, bankDetails] = await Promise.all([
    getIntegrationValue("STRIPE_SECRET_KEY"),
    getIntegrationValue("STRIPE_WEBHOOK_SECRET"),
    getIntegrationValue("BANK_TRANSFER_DETAILS"),
  ]);
  return {
    stripeEnabled: Boolean(stripeSecretKey && stripeSecretKey.startsWith("sk_")),
    stripeSecretKey,
    stripeWebhookSecret,
    bankDetails,
  };
}

export function buildPublicInvoiceUrl(shareToken: string, origin?: string): string {
  const base = (origin || DEFAULT_PUBLIC_ORIGIN).replace(/\/+$/, "");
  return `${base}/invoice/${encodeURIComponent(shareToken)}`;
}

export function generateInvoiceShareToken(): string {
  return crypto.randomBytes(18).toString("base64url");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function ensureInvoiceShareToken(invoiceId: string): Promise<{ ok: boolean; token?: string; invoice?: any; error?: string }> {
  const db = await getAdminDb();
  if (!db) return { ok: false, error: "Database not configured." };

  const { data: invoice, error } = await db
    .from("invoices")
    .select("*")
    .eq("id", invoiceId)
    .maybeSingle();

  if (error || !invoice) {
    return { ok: false, error: "Invoice not found." };
  }

  if (invoice.share_token && String(invoice.share_token).trim().length >= 8) {
    return { ok: true, token: String(invoice.share_token), invoice };
  }

  const token = generateInvoiceShareToken();
  const { error: updErr } = await db
    .from("invoices")
    .update({ share_token: token, updated_at: new Date().toISOString() })
    .eq("id", invoiceId);

  if (updErr) {
    return { ok: false, error: updErr.message };
  }
  return { ok: true, token, invoice: { ...invoice, share_token: token } };
}

export async function loadInvoiceByToken(shareToken: string) {
  const db = await getAdminDb();
  if (!db) return { ok: false as const, status: 503, error: "Database not configured." };

  const { data: invoice, error } = await db
    .from("invoices")
    .select("*")
    .eq("share_token", shareToken)
    .maybeSingle();

  if (error) {
    return { ok: false as const, status: 500, error: "Could not load invoice." };
  }
  if (!invoice) {
    return { ok: false as const, status: 404, error: "Invoice not found or link expired." };
  }
  return { ok: true as const, invoice };
}

export async function createStripeCheckoutSessionForInvoice(params: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  invoice: any;
  origin?: string;
}): Promise<{ ok: true; url: string; sessionId: string } | { ok: false; error: string }> {
  const cfg = await getPaymentRuntimeConfig();
  if (!cfg.stripeEnabled) {
    return {
      ok: false,
      error: "Online card payments are not configured yet. Please use Bank Transfer below or contact billing.",
    };
  }

  const settlement = computeInvoiceSettlement({
    total: Number(params.invoice.total || 0),
    amount_paid: Number(params.invoice.amount_paid || 0),
    status: String(params.invoice.status || ""),
    currency: String(params.invoice.currency || "USD"),
  });

  if (settlement.wasAlreadyPaid || settlement.remainingBalance <= 0) {
    return { ok: false, error: "This invoice has already been paid in full." };
  }

  const currency = String(params.invoice.currency || "USD").toUpperCase().trim();
  const unitAmount = formatStripeUnitAmount(settlement.remainingBalance, currency);
  if (unitAmount < 50 && currency === "USD") {
    return { ok: false, error: "Invoice balance is below the minimum card charge ($0.50)." };
  }

  const shareToken = String(params.invoice.share_token || "");
  const invoiceUrl = buildPublicInvoiceUrl(shareToken, params.origin);
  const body = new URLSearchParams();
  body.set("mode", "payment");
  body.set("success_url", `${invoiceUrl}?paid=1&session_id={CHECKOUT_SESSION_ID}`);
  body.set("cancel_url", `${invoiceUrl}?cancelled=1`);
  body.set("line_items[0][quantity]", "1");
  body.set("line_items[0][price_data][currency]", currency.toLowerCase());
  body.set("line_items[0][price_data][unit_amount]", String(unitAmount));
  body.set(
    "line_items[0][price_data][product_data][name]",
    `Invoice ${String(params.invoice.number || "")} — Aymo Digital`.slice(0, 120),
  );
  body.set(
    "line_items[0][price_data][product_data][description]",
    `Payment for ${String(params.invoice.client_name || "Client")}`.slice(0, 200),
  );
  body.set("metadata[invoice_id]", String(params.invoice.id));
  body.set("metadata[invoice_number]", String(params.invoice.number || ""));
  body.set("metadata[share_token]", shareToken);
  if (params.invoice.client_email) {
    body.set("customer_email", String(params.invoice.client_email).trim());
  }

  try {
    const resp = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.stripeSecretKey}`,
        "content-type": "application/x-www-form-urlencoded",
      },
      body: body.toString(),
    });
    const json = (await resp.json().catch(() => ({}))) as {
      id?: string;
      url?: string;
      error?: { message?: string };
    };
    if (!resp.ok || !json.url || !json.id) {
      return {
        ok: false,
        error: json.error?.message || `Stripe Checkout failed (HTTP ${resp.status}).`,
      };
    }

    const db = await getAdminDb();
    if (db) {
      await db
        .from("invoices")
        .update({ stripe_url: json.url, updated_at: new Date().toISOString() })
        .eq("id", params.invoice.id);
    }

    return { ok: true, url: json.url, sessionId: json.id };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Could not reach Stripe Checkout.",
    };
  }
}

export async function settleInvoicePayment(params: {
  invoiceId: string;
  amountPaid?: number;
  method: string;
  reference: string;
  actor?: string;
  origin?: string;
  proofIdToVerify?: string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
}): Promise<{ ok: true; alreadyPaid: boolean; invoice: any } | { ok: false; error: string }> {
  const db = await getAdminDb();
  if (!db) return { ok: false, error: "Database not configured." };

  const { data: invoice, error } = await db
    .from("invoices")
    .select("*")
    .eq("id", params.invoiceId)
    .maybeSingle();

  if (error || !invoice) {
    return { ok: false, error: "Invoice not found." };
  }

  const settlement = computeInvoiceSettlement(
    {
      total: Number(invoice.total || 0),
      amount_paid: Number(invoice.amount_paid || 0),
      status: String(invoice.status || ""),
      currency: String(invoice.currency || "USD"),
    },
    params.amountPaid,
  );

  // Idempotent: do not re-trigger receipts/kickoff if already settled
  if (settlement.wasAlreadyPaid) {
    return { ok: true, alreadyPaid: true, invoice };
  }

  const paidAt = new Date().toISOString();
  let updatedNotes = String(invoice.notes || "");
  if (params.proofIdToVerify) {
    const res = updateBankProofStatusInNotes(updatedNotes, params.proofIdToVerify, {
      status: "verified",
      reviewedBy: params.actor || "admin",
      reviewedAt: paidAt,
    });
    updatedNotes = res.notes;
  }

  let shareToken = invoice.share_token ? String(invoice.share_token) : "";
  if (!shareToken || shareToken.length < 8) {
    shareToken = generateInvoiceShareToken();
  }

  const nextStatus = settlement.isFullyPaid ? "paid" : "partial";
  const updatePatch = {
    status: nextStatus,
    amount_paid: settlement.nextAmountPaid,
    paid_at: settlement.isFullyPaid ? paidAt : invoice.paid_at,
    payment_method: params.method,
    notes: updatedNotes || null,
    share_token: shareToken,
    updated_at: paidAt,
  };

  const { data: updatedInv, error: updErr } = await db
    .from("invoices")
    .update(updatePatch)
    .eq("id", invoice.id)
    .select("*")
    .single();

  if (updErr) {
    return { ok: false, error: updErr.message };
  }

  const currency = String(updatedInv.currency || "USD").toUpperCase();
  const formattedPaid = formatMoney(settlement.nextAmountPaid, currency);
  const invoiceUrl = buildPublicInvoiceUrl(shareToken, params.origin);
  const clientEmail = updatedInv.client_email ? String(updatedInv.client_email).trim() : "";

  // Audit activity + client notification in Supabase
  if (updatedInv.client_id) {
    try {
      await db.from("client_activities").insert({
        client_id: updatedInv.client_id,
        action: settlement.isFullyPaid ? "invoice_paid" : "invoice_partial_payment",
        description: `Payment of ${formattedPaid} confirmed for Invoice #${updatedInv.number} via ${params.method} (Ref: ${params.reference}).`,
      });
      await db.from("client_notifications").insert({
        client_id: updatedInv.client_id,
        title: `Payment confirmed — #${updatedInv.number}`,
        body: `${formattedPaid} received via ${params.method}. Your PDF receipt is ready.`,
        kind: "success",
        link: `/invoice/${shareToken}`,
      });
    } catch {
      // Non-blocking audit mirrors
    }
  }

  // Send HTML/PDF-ready Receipt Email to Client
  if (clientEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)) {
    const receipt = buildReceiptEmailMessages({
      invoice: {
        id: String(updatedInv.id),
        number: String(updatedInv.number),
        client_name: String(updatedInv.client_name || "Client"),
        client_email: clientEmail,
        total: Number(updatedInv.total || 0),
        amount_paid: settlement.nextAmountPaid,
        currency,
        share_token: shareToken,
      },
      paymentMethod: params.method,
      reference: params.reference,
      amountPaid: settlement.nextAmountPaid,
      paidAt,
      invoiceUrl,
    });
    void sendUnifiedEmail({
      to: clientEmail,
      subject: receipt.subject,
      text: receipt.text,
      html: receipt.html,
      eventType: "invoice_receipt_sent",
      clientId: updatedInv.client_id ? String(updatedInv.client_id) : null,
    }).catch(() => {});

    // Trigger automated project kickoff email/WhatsApp once paid in full
    if (settlement.isFullyPaid) {
      void triggerClientLifecycleNotification({
        clientId: updatedInv.client_id ? String(updatedInv.client_id) : null,
        clientName: String(updatedInv.client_name || "Client"),
        clientEmail,
        event: "project_started",
        projectTitle: `Invoice #${updatedInv.number}`,
        extraNote: `Receipt: ${invoiceUrl}`,
      }).catch(() => {});
    }
  }

  // Notify Admin via Email + WhatsApp + Web Push
  const [adminEmailTarget, adminWaNumber] = await Promise.all([
    getIntegrationValue("ADMIN_ALERT_EMAIL"),
    getIntegrationValue("WHATSAPP_ADMIN_NOTIFY_NUMBER"),
  ]);
  const targetAdminEmail =
    adminEmailTarget && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(adminEmailTarget)
      ? adminEmailTarget
      : DEFAULT_ADMIN_ALERT_EMAIL;

  void sendUnifiedEmail({
    to: targetAdminEmail,
    subject: `💰 Payment Received: #${updatedInv.number} — ${formattedPaid}`,
    text: `Client: ${updatedInv.client_name}\nAmount: ${formattedPaid}\nMethod: ${params.method}\nReference: ${params.reference}\nReceipt: ${invoiceUrl}`,
    html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e5e0d8;border-radius:16px;background:#faf8f5;color:#261a14;"><p style="margin:0 0 6px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#059669;">Payment Confirmed</p><h2 style="margin:0 0 12px;">Invoice #${String(updatedInv.number)} — ${formattedPaid}</h2><p style="margin:0 0 16px;font-size:14px;">Client: <strong>${String(updatedInv.client_name)}</strong><br/>Method: ${params.method}<br/>Ref: <code>${params.reference}</code></p><a href="${invoiceUrl}" style="display:inline-block;padding:10px 18px;border-radius:10px;background:#261a14;color:#fff;text-decoration:none;font-size:13px;font-weight:600;">Open Receipt</a></div>`,
    eventType: "invoice_paid_admin",
    clientId: updatedInv.client_id ? String(updatedInv.client_id) : null,
  }).catch(() => {});

  if (adminWaNumber && adminWaNumber.replace(/\D/g, "").length >= 9) {
    void sendWhatsAppMessage({
      to: adminWaNumber,
      body: `💰 Invoice Paid!\n#${updatedInv.number} — ${formattedPaid}\nClient: ${updatedInv.client_name}\nMethod: ${params.method}\nRef: ${params.reference}`,
      eventType: "invoice_paid_whatsapp",
      clientId: updatedInv.client_id ? String(updatedInv.client_id) : null,
    }).catch(() => {});
  }

  // Native Web Push to Admin + Client (free, zero WhatsApp cost)
  void sendPushToRole({
    roles: ["admin"],
    kind: "invoice_paid",
    title: `Payment received: ${formattedPaid}`,
    body: `${updatedInv.client_name} paid Invoice #${updatedInv.number} (${params.method})`,
    url: "/admin/invoices",
    tag: `invoice-paid-${updatedInv.id}`,
    requireInteraction: true,
  }).catch(() => {});

  if (clientEmail) {
    void sendPushToRole({
      roles: ["client"],
      email: clientEmail,
      kind: params.proofIdToVerify ? "bank_proof_verified" : "invoice_paid",
      title: `Payment confirmed — #${updatedInv.number}`,
      body: `Your ${formattedPaid} receipt is ready. Project kickoff has started!`,
      url: `/invoice/${shareToken}`,
      tag: `client-receipt-${updatedInv.id}`,
    }).catch(() => {});
  }

  // Auto-calculate & credit Client Referral commission if referred
  void import("./growth-ops.server.ts")
    .then(({ recordReferralCommissionForPaidInvoice }) =>
      recordReferralCommissionForPaidInvoice({
        invoice: updatedInv,
        amountPaid: settlement.nextAmountPaid,
      }),
    )
    .catch(() => {});

  return { ok: true, alreadyPaid: false, invoice: updatedInv };
}

export async function recordBankTransferProof(params: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  invoice: any;
  reference: string;
  payerName: string;
  bankName: string;
  amount: number;
  note?: string;
}): Promise<{ ok: true; entry: BankProofEntry } | { ok: false; error: string }> {
  const db = await getAdminDb();
  if (!db) return { ok: false, error: "Database not configured." };

  const entry: BankProofEntry = {
    id: crypto.randomBytes(6).toString("hex"),
    reference: params.reference.trim().slice(0, 120),
    payerName: params.payerName.trim().slice(0, 120),
    bankName: params.bankName.trim().slice(0, 120),
    amount: Number.isFinite(params.amount) && params.amount > 0 ? Number(params.amount) : Number(params.invoice.total || 0),
    currency: String(params.invoice.currency || "USD").toUpperCase(),
    submittedAt: new Date().toISOString(),
    status: "pending",
    ...(params.note?.trim() ? { note: params.note.trim().slice(0, 300) } : {}),
  };

  const updatedNotes = appendBankProofMarker(params.invoice.notes, entry);
  const { error } = await db
    .from("invoices")
    .update({ notes: updatedNotes, updated_at: entry.submittedAt })
    .eq("id", params.invoice.id);

  if (error) {
    return { ok: false, error: error.message };
  }

  if (params.invoice.client_id) {
    try {
      await db.from("client_billing_requests").insert({
        client_id: params.invoice.client_id,
        title: `Bank Transfer Proof — Invoice #${params.invoice.number}`,
        description: `Ref: ${entry.reference} | Bank: ${entry.bankName} | Payer: ${entry.payerName}${entry.note ? ` | Note: ${entry.note}` : ""}`,
        amount: entry.amount,
        currency: entry.currency,
        status: "pending",
      });
    } catch {
      // Non-blocking mirror to client billing requests
    }
  }

  const formatted = formatMoney(entry.amount, entry.currency);
  void sendPushToRole({
    roles: ["admin"],
    kind: "bank_proof_submitted",
    title: `Bank proof submitted (#${params.invoice.number})`,
    body: `${entry.payerName} sent ${formatted} (${entry.bankName} · ${entry.reference})`,
    url: "/admin/invoices",
    tag: `bank-proof-${params.invoice.id}`,
    requireInteraction: true,
  }).catch(() => {});

  return { ok: true, entry };
}

export async function rejectBankTransferProof(params: {
  invoiceId: string;
  proofId: string;
  actor: string;
  reason?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const db = await getAdminDb();
  if (!db) return { ok: false, error: "Database not configured." };

  const { data: invoice, error } = await db
    .from("invoices")
    .select("id, notes")
    .eq("id", params.invoiceId)
    .maybeSingle();

  if (error || !invoice) return { ok: false, error: "Invoice not found." };

  const res = updateBankProofStatusInNotes(invoice.notes, params.proofId, {
    status: "rejected",
    reviewedBy: params.actor,
    ...(params.reason ? { rejectionReason: params.reason } : {}),
  });

  if (!res.updatedEntry) {
    return { ok: false, error: "Bank proof entry not found." };
  }

  const { error: updErr } = await db
    .from("invoices")
    .update({ notes: res.notes, updated_at: new Date().toISOString() })
    .eq("id", invoice.id);

  return updErr ? { ok: false, error: updErr.message } : { ok: true };
}

export async function sendInvoiceShareEmail(params: {
  invoiceId: string;
  origin?: string;
}): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const ensured = await ensureInvoiceShareToken(params.invoiceId);
  if (!ensured.ok || !ensured.token || !ensured.invoice) {
    return { ok: false, error: ensured.error || "Invoice unavailable." };
  }

  const inv = ensured.invoice;
  const to = inv.client_email ? String(inv.client_email).trim() : "";
  if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return { ok: false, error: "Add a valid client email on this invoice before sending." };
  }

  const cfg = await getPaymentRuntimeConfig();
  const url = buildPublicInvoiceUrl(ensured.token, params.origin);
  const email = buildInvoiceShareEmailMessages({
    invoice: {
      id: String(inv.id),
      number: String(inv.number),
      client_name: String(inv.client_name || "Client"),
      client_email: to,
      total: Number(inv.total || 0),
      amount_paid: Number(inv.amount_paid || 0),
      currency: String(inv.currency || "USD"),
      due_date: inv.due_date ? String(inv.due_date) : null,
      share_token: ensured.token,
    },
    invoiceUrl: url,
    bankDetails: cfg.bankDetails,
  });

  const sendRes = await sendUnifiedEmail({
    to,
    subject: email.subject,
    text: email.text,
    html: email.html,
    eventType: "invoice_share_sent",
    clientId: inv.client_id ? String(inv.client_id) : null,
  });

  if (!sendRes.ok) {
    return { ok: false, error: sendRes.error };
  }

  const db = await getAdminDb();
  if (db && String(inv.status || "draft") === "draft") {
    await db
      .from("invoices")
      .update({ status: "sent", updated_at: new Date().toISOString() })
      .eq("id", inv.id);
  }

  return { ok: true, url };
}

export function sanitizeInvoiceForPublicView(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  invoice: any,
) {
  return {
    id: String(invoice.id),
    number: String(invoice.number || "INV"),
    client_name: String(invoice.client_name || "Client"),
    client_email: invoice.client_email ? String(invoice.client_email) : null,
    currency: String(invoice.currency || "USD").toUpperCase(),
    items: Array.isArray(invoice.items) ? invoice.items : [],
    subtotal: Number(invoice.subtotal || 0),
    tax: Number(invoice.tax || 0),
    total: Number(invoice.total || 0),
    amount_paid: Number(invoice.amount_paid || 0),
    status: String(invoice.status || "sent"),
    due_date: invoice.due_date ? String(invoice.due_date) : null,
    paid_at: invoice.paid_at ? String(invoice.paid_at) : null,
    payment_method: invoice.payment_method ? String(invoice.payment_method) : null,
    notes: stripBankProofMarkers(invoice.notes ? String(invoice.notes) : ""),
    bankProofs: parseBankProofEntries(invoice.notes ? String(invoice.notes) : ""),
    created_at: invoice.created_at ? String(invoice.created_at) : new Date().toISOString(),
    share_token: String(invoice.share_token || ""),
  };
}
