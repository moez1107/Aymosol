import { createHash, randomBytes } from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  buildAutoInvoiceNumber,
  computeProposalTotals,
  isProposalExpired,
  isValidShareToken,
  normalizeProposalItems,
  formatMoneySymbol,
} from "@/lib/proposal-helpers";
import {
  getSupabaseServerConfigIssue,
  isSupabaseServerReady,
} from "@/integrations/supabase/server-env";
import {
  getIntegrationValue,
  sendUnifiedEmail,
  sendWhatsAppMessage,
} from "@/lib/integrations.server";
import { sendPushToRole } from "@/lib/web-push.server";

const DecisionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("accept"),
    signerName: z.string().trim().min(2, "Please enter your full legal name.").max(120),
    signerEmail: z.string().trim().email("Please enter a valid email address.").max(180).optional().or(z.literal("")),
    signerCompany: z.string().trim().max(140).optional(),
    note: z.string().trim().max(1000).optional(),
    agreedToTerms: z.literal(true, {
      errorMap: () => ({ message: "Please confirm you accept this proposal scope and terms." }),
    }),
  }),
  z.object({
    action: z.literal("decline"),
    reason: z.string().trim().max(1000).optional(),
  }),
]);

const RATE_WINDOW_MS = 60_000;
const RATE_MAX = 30;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRate(request: Request, suffix: string): boolean {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const key = createHash("sha256").update(`${ip}:${suffix}`).digest("hex").slice(0, 16);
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

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function extractSignatureReceipt(notes: string | null): {
  signerName: string | null;
  signatureHash: string | null;
  signedAt: string | null;
  cleanNotes: string;
} {
  const raw = (notes ?? "").trim();
  const match = raw.match(
    /\[E-SIGNED\]\s*Signer:\s*([^|]+)\|\s*Hash:\s*([a-f0-9]{12,64})\s*\|\s*At:\s*([^\n]+)/i,
  );
  if (!match) {
    return { signerName: null, signatureHash: null, signedAt: null, cleanNotes: raw };
  }
  return {
    signerName: match[1]?.trim() || null,
    signatureHash: match[2]?.trim() || null,
    signedAt: match[3]?.trim() || null,
    cleanNotes: raw.replace(match[0], "").trim(),
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getAdminDb(): Promise<any | null> {
  if (!isSupabaseServerReady() || getSupabaseServerConfigIssue()) {
    return null;
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
  return supabaseAdmin;
}

const DEFAULT_ADMIN_ALERT_EMAIL = "aymo.digital2801@gmail.com";

export const Route = createFileRoute("/api/proposals/$token")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const token = (params.token ?? "").trim();
        if (!isValidShareToken(token)) {
          return Response.json({ ok: false, error: "Invalid proposal link." }, { status: 400 });
        }
        if (!checkRate(request, "get")) {
          return Response.json({ ok: false, error: "Too many requests." }, { status: 429 });
        }

        const db = await getAdminDb();
        if (!db) {
          return Response.json(
            { ok: false, error: "Database credentials not configured on server." },
            { status: 503 },
          );
        }

        const { data: prop, error } = await db
          .from("proposals")
          .select(
            "id, title, client_id, client_name, client_email, currency, items, subtotal, discount, total, notes, status, valid_until, share_token, viewed_at, accepted_at, created_at, updated_at",
          )
          .eq("share_token", token)
          .maybeSingle();

        if (error) {
          return Response.json({ ok: false, error: "Could not load proposal." }, { status: 500 });
        }
        if (!prop) {
          return Response.json({ ok: false, error: "Proposal not found or link expired." }, { status: 404 });
        }

        // Record first view timestamp and promote draft/sent -> viewed
        let currentStatus = String(prop.status || "draft");
        let viewedAt = prop.viewed_at ? String(prop.viewed_at) : null;
        if (!viewedAt && (currentStatus === "draft" || currentStatus === "sent")) {
          viewedAt = new Date().toISOString();
          currentStatus = "viewed";
          await db
            .from("proposals")
            .update({ viewed_at: viewedAt, status: "viewed", updated_at: viewedAt })
            .eq("id", prop.id);
        }

        // Load any auto-generated or linked invoice
        const { data: invoice } = await db
          .from("invoices")
          .select("id, number, currency, total, amount_paid, status, due_date, share_token, created_at")
          .eq("proposal_id", prop.id)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        // Load signature record from client_contracts when client_id is linked
        let contractSig: { signerName: string | null; signatureHash: string | null; signedAt: string | null } | null = null;
        if (prop.client_id) {
          const { data: cRow } = await db
            .from("client_contracts")
            .select("signer_name, signature_hash, signed_at")
            .eq("client_id", prop.client_id)
            .eq("contract_key", `proposal:${prop.id}`)
            .maybeSingle();
          if (cRow?.signature_hash) {
            contractSig = {
              signerName: cRow.signer_name ? String(cRow.signer_name) : null,
              signatureHash: String(cRow.signature_hash),
              signedAt: cRow.signed_at ? String(cRow.signed_at) : null,
            };
          }
        }

        const noteSig = extractSignatureReceipt(prop.notes ? String(prop.notes) : null);
        const items = normalizeProposalItems(prop.items);
        const totals = computeProposalTotals(
          items,
          Number(prop.discount || 0),
          Number(prop.subtotal || 0),
          Number(prop.total || 0),
        );
        const expired = isProposalExpired(prop.valid_until ? String(prop.valid_until) : null);

        return Response.json(
          {
            ok: true,
            proposal: {
              id: String(prop.id),
              title: String(prop.title),
              clientName: String(prop.client_name),
              clientEmail: prop.client_email ? String(prop.client_email) : null,
              currency: String(prop.currency || "USD").toUpperCase(),
              items,
              subtotal: totals.subtotal,
              discount: totals.discount,
              total: totals.total,
              notes: noteSig.cleanNotes,
              status: currentStatus,
              validUntil: prop.valid_until ? String(prop.valid_until) : null,
              expired,
              viewedAt,
              acceptedAt: prop.accepted_at ? String(prop.accepted_at) : null,
              createdAt: String(prop.created_at),
              signature: contractSig?.signatureHash
                ? contractSig
                : noteSig.signatureHash
                  ? {
                      signerName: noteSig.signerName,
                      signatureHash: noteSig.signatureHash,
                      signedAt: noteSig.signedAt,
                    }
                  : null,
              invoice: invoice
                ? {
                    id: String(invoice.id),
                    number: String(invoice.number),
                    currency: String(invoice.currency || prop.currency || "USD"),
                    total: Number(invoice.total || 0),
                    amountPaid: Number(invoice.amount_paid || 0),
                    status: String(invoice.status || "sent"),
                    dueDate: invoice.due_date ? String(invoice.due_date) : null,
                    createdAt: String(invoice.created_at),
                  }
                : null,
            },
          },
          { headers: { "cache-control": "no-store" } },
        );
      },

      POST: async ({ request, params }) => {
        const token = (params.token ?? "").trim();
        if (!isValidShareToken(token)) {
          return Response.json({ ok: false, error: "Invalid proposal link." }, { status: 400 });
        }
        if (!checkRate(request, "post")) {
          return Response.json({ ok: false, error: "Too many requests. Please wait a minute." }, { status: 429 });
        }

        const rawText = await request.text();
        if (!rawText || rawText.length > 16_000) {
          return Response.json({ ok: false, error: "Invalid payload size." }, { status: 400 });
        }
        let jsonBody: unknown;
        try {
          jsonBody = JSON.parse(rawText);
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
        }

        const parsed = DecisionSchema.safeParse(jsonBody);
        if (!parsed.success) {
          const msg = parsed.error.issues[0]?.message || "Please check your submission.";
          return Response.json({ ok: false, error: msg }, { status: 400 });
        }

        const db = await getAdminDb();
        if (!db) {
          return Response.json(
            { ok: false, error: "Database credentials not configured on server." },
            { status: 503 },
          );
        }

        const { data: prop, error } = await db
          .from("proposals")
          .select(
            "id, title, client_id, client_name, client_email, currency, items, subtotal, discount, total, notes, status, valid_until, share_token, accepted_at",
          )
          .eq("share_token", token)
          .maybeSingle();

        if (error || !prop) {
          return Response.json({ ok: false, error: "Proposal not found." }, { status: 404 });
        }

        const status = String(prop.status || "draft");
        if (status === "accepted") {
          return Response.json(
            { ok: false, error: "This proposal has already been accepted and signed." },
            { status: 409 },
          );
        }
        if (status === "declined") {
          return Response.json(
            { ok: false, error: "This proposal has already been declined." },
            { status: 409 },
          );
        }

        const nowIso = new Date().toISOString();
        const existingNotes = (prop.notes ? String(prop.notes) : "").trim();
        const currency = String(prop.currency || "USD").toUpperCase();
        const items = normalizeProposalItems(prop.items);
        const totals = computeProposalTotals(
          items,
          Number(prop.discount || 0),
          Number(prop.subtotal || 0),
          Number(prop.total || 0),
        );

        // ── DECLINE FLOW ──
        if (parsed.data.action === "decline") {
          const reason = parsed.data.reason?.trim() || "No reason provided.";
          const updatedNotes = [existingNotes, `[DECLINED] ${nowIso} — ${reason}`]
            .filter(Boolean)
            .join("\n\n");

          await db
            .from("proposals")
            .update({ status: "declined", notes: updatedNotes, updated_at: nowIso })
            .eq("id", prop.id);

          const adminEmailTarget =
            (await getIntegrationValue("ADMIN_ALERT_EMAIL")) || DEFAULT_ADMIN_ALERT_EMAIL;
          void sendUnifiedEmail({
            to: adminEmailTarget,
            subject: `Proposal Declined: ${prop.title} (${prop.client_name})`,
            text: `${prop.client_name} declined proposal "${prop.title}".\nReason: ${reason}\n\nOpen Admin Proposals: https://www.aymo.digital/admin/proposals`,
            html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e5e0d8;border-radius:16px;background:#faf8f5;color:#261a14;"><h2 style="margin:0 0 10px;">Proposal Declined</h2><p style="margin:0 0 10px;font-size:14px;"><strong>${escapeHtml(String(prop.client_name))}</strong> declined <strong>${escapeHtml(String(prop.title))}</strong>.</p><p style="margin:0 0 16px;font-size:13px;color:#5c4d44;">Reason: ${escapeHtml(reason)}</p><a href="https://www.aymo.digital/admin/proposals" style="display:inline-block;padding:10px 18px;border-radius:10px;background:#261a14;color:#fff;text-decoration:none;font-size:13px;font-weight:600;">Open Proposals</a></div>`,
            eventType: "proposal_declined",
            clientId: prop.client_id ? String(prop.client_id) : null,
          }).catch(() => {});

          void sendPushToRole({
            roles: ["admin"],
            kind: "proposal_declined",
            title: `Proposal declined: ${String(prop.client_name)}`,
            body: `${String(prop.title)} — ${reason}`,
            url: "/admin/proposals",
            tag: `proposal-declined-${prop.id}`,
          }).catch(() => {});

          return Response.json({ ok: true, status: "declined" });
        }

        // ── ACCEPT & E-SIGN FLOW ──
        if (isProposalExpired(prop.valid_until ? String(prop.valid_until) : null)) {
          return Response.json(
            { ok: false, error: "This proposal has expired. Contact AYMO DIGITAL for an updated quote." },
            { status: 400 },
          );
        }

        const signerName = parsed.data.signerName.trim();
        const signerEmail =
          (parsed.data.signerEmail || "").trim().toLowerCase() ||
          (prop.client_email ? String(prop.client_email).trim().toLowerCase() : "");
        const note = parsed.data.note?.trim() || "";

        const sigPayload = JSON.stringify({
          proposalId: String(prop.id),
          shareToken: token,
          signerName,
          signerEmail,
          currency,
          total: totals.total,
          acceptedAt: nowIso,
        });
        const signatureHash = createHash("sha256").update(sigPayload).digest("hex");

        const receiptLine = `[E-SIGNED] Signer: ${signerName.replace(/\|/g, "/")} | Hash: ${signatureHash} | At: ${nowIso}`;
        const updatedNotes = [
          existingNotes,
          note ? `Client acceptance note: ${note}` : "",
          receiptLine,
        ]
          .filter(Boolean)
          .join("\n\n");

        const { error: updErr } = await db
          .from("proposals")
          .update({
            status: "accepted",
            accepted_at: nowIso,
            notes: updatedNotes,
            updated_at: nowIso,
          })
          .eq("id", prop.id);

        if (updErr) {
          return Response.json({ ok: false, error: "Could not save signature." }, { status: 500 });
        }

        // Record permanent contract signature when client_id is linked (best-effort)
        if (prop.client_id) {
          try {
            await db.from("client_contracts").upsert(
              {
                client_id: prop.client_id,
                contract_key: `proposal:${prop.id}`,
                title: String(prop.title),
                contract_type: "Proposal",
                summary: `Approved proposal for ${formatMoneySymbol(currency, totals.total)}`,
                status: "signed",
                signer_name: signerName,
                signature_hash: signatureHash,
                signed_at: nowIso,
                updated_at: nowIso,
              },
              { onConflict: "client_id,contract_key" },
            );
            await db.from("client_activities").insert({
              client_id: prop.client_id,
              action: "proposal_signed",
              description: `Signed & accepted proposal "${prop.title}" (${formatMoneySymbol(currency, totals.total)}).`,
            });
          } catch {
            // Non-blocking audit mirror
          }
        }

        // Auto-create linked invoice (idempotent)
        let invoiceSummary: {
          id: string;
          number: string;
          currency: string;
          total: number;
          status: string;
          dueDate: string | null;
        } | null = null;

        try {
          const { data: existingInv } = await db
            .from("invoices")
            .select("id, number, currency, total, status, due_date")
            .eq("proposal_id", prop.id)
            .limit(1)
            .maybeSingle();

          if (existingInv) {
            invoiceSummary = {
              id: String(existingInv.id),
              number: String(existingInv.number),
              currency: String(existingInv.currency || currency),
              total: Number(existingInv.total || totals.total),
              status: String(existingInv.status || "sent"),
              dueDate: existingInv.due_date ? String(existingInv.due_date) : null,
            };
          } else {
            const dueDate = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);
            const invoiceNumber = buildAutoInvoiceNumber(String(prop.id), nowIso);
            const invoiceItems =
              items.length > 0
                ? items.map((it) => ({
                    name: it.name,
                    description: it.detail,
                    qty: it.qty,
                    price: it.price,
                  }))
                : [{ name: String(prop.title), qty: 1, price: totals.total }];

            const { data: createdInv } = await db
              .from("invoices")
              .insert({
                number: invoiceNumber,
                proposal_id: prop.id,
                client_id: prop.client_id ?? null,
                client_name: String(prop.client_name),
                client_email: signerEmail || null,
                currency,
                items: invoiceItems,
                subtotal: totals.subtotal,
                tax: 0,
                total: totals.total,
                amount_paid: 0,
                status: "sent",
                due_date: dueDate,
                share_token: randomBytes(18).toString("base64url"),
                notes: `Auto-generated upon E-signature acceptance of proposal "${prop.title}" (Signer: ${signerName}, Hash: ${signatureHash.slice(0, 16)}…).`,
              })
              .select("id, number, currency, total, status, due_date, share_token")
              .single();

            if (createdInv) {
              invoiceSummary = {
                id: String(createdInv.id),
                number: String(createdInv.number),
                currency: String(createdInv.currency || currency),
                total: Number(createdInv.total || totals.total),
                status: String(createdInv.status || "sent"),
                dueDate: createdInv.due_date ? String(createdInv.due_date) : null,
              };
            }
          }
        } catch {
          // Non-blocking invoice mirror
        }

        // Dispatch confirmation emails + WhatsApp alert asynchronously
        const formattedTotal = formatMoneySymbol(currency, totals.total);
        const proposalUrl = `https://www.aymo.digital/proposal/${encodeURIComponent(token)}`;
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
          replyTo: signerEmail || undefined,
          subject: `✅ Proposal Signed: ${prop.title} — ${formattedTotal}`,
          text: `${signerName} accepted and E-signed "${prop.title}" (${formattedTotal}).\nInvoice: ${invoiceSummary?.number || "pending"}\nSignature Hash: ${signatureHash}\nView: ${proposalUrl}`,
          html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e5e0d8;border-radius:16px;background:#faf8f5;color:#261a14;"><p style="margin:0 0 6px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#059669;">Proposal Accepted &amp; E-Signed</p><h2 style="margin:0 0 12px;">${escapeHtml(String(prop.title))}</h2><p style="margin:0 0 14px;font-size:14px;line-height:1.6;">Signed by <strong>${escapeHtml(signerName)}</strong> (${escapeHtml(signerEmail || "no email")}) for <strong>${escapeHtml(formattedTotal)}</strong>.</p>${invoiceSummary ? `<p style="margin:0 0 12px;font-size:13px;color:#5c4d44;">Auto-generated Invoice: <strong>${escapeHtml(invoiceSummary.number)}</strong></p>` : ""}<p style="margin:0 0 18px;font-size:11px;font-family:monospace;color:#5c4d44;">Hash: ${signatureHash}</p><a href="${proposalUrl}" style="display:inline-block;padding:10px 18px;border-radius:10px;background:#261a14;color:#fff;text-decoration:none;font-size:13px;font-weight:600;">View Signed Proposal</a></div>`,
          eventType: "proposal_signed_admin",
          clientId: prop.client_id ? String(prop.client_id) : null,
        }).catch(() => {});

        if (adminWaNumber && adminWaNumber.replace(/\D/g, "").length >= 9) {
          void sendWhatsAppMessage({
            to: adminWaNumber,
            body: `✅ Proposal Signed!\nTitle: ${prop.title}\nClient: ${signerName}\nTotal: ${formattedTotal}${invoiceSummary ? `\nInvoice: ${invoiceSummary.number}` : ""}\nLink: ${proposalUrl}`,
            eventType: "proposal_signed_whatsapp",
            clientId: prop.client_id ? String(prop.client_id) : null,
          }).catch(() => {});
        }

        if (signerEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(signerEmail)) {
          void sendUnifiedEmail({
            to: signerEmail,
            subject: `Signed Copy: ${prop.title} — AYMO DIGITAL`,
            text: `Hi ${signerName},\n\nThank you for accepting "${prop.title}" (${formattedTotal}).\nSignature Hash: ${signatureHash}${invoiceSummary ? `\nInvoice Number: ${invoiceSummary.number}` : ""}\n\nView or print your signed copy anytime: ${proposalUrl}\n\nWarm regards,\nAYMO DIGITAL`,
            html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e5e0d8;border-radius:16px;background:#faf8f5;color:#261a14;"><h2 style="margin:0 0 10px;">Proposal Confirmed &amp; Signed</h2><p style="margin:0 0 14px;font-size:14px;line-height:1.6;">Hi ${escapeHtml(signerName)}, thank you for accepting <strong>${escapeHtml(String(prop.title))}</strong> for <strong>${escapeHtml(formattedTotal)}</strong>.</p>${invoiceSummary ? `<p style="margin:0 0 12px;font-size:13px;">Your invoice <strong>${escapeHtml(invoiceSummary.number)}</strong> has been generated and is ready in your billing portal.</p>` : ""}<p style="margin:0 0 18px;font-size:11px;font-family:monospace;color:#5c4d44;">Verification Hash: ${signatureHash.slice(0, 24)}…</p><a href="${proposalUrl}" style="display:inline-block;padding:10px 18px;border-radius:10px;background:#261a14;color:#fff;text-decoration:none;font-size:13px;font-weight:600;">View Signed Proposal &amp; PDF</a></div>`,
            eventType: "proposal_signed_client",
            clientId: prop.client_id ? String(prop.client_id) : null,
          }).catch(() => {});
        }

        void sendPushToRole({
          roles: ["admin"],
          kind: "proposal_signed",
          title: `Proposal signed: ${formattedTotal}`,
          body: `${signerName} E-signed "${String(prop.title)}"`,
          url: "/admin/proposals",
          tag: `proposal-signed-${prop.id}`,
          requireInteraction: true,
        }).catch(() => {});

        return Response.json({
          ok: true,
          status: "accepted",
          acceptedAt: nowIso,
          signature: { signerName, signatureHash, signedAt: nowIso },
          invoice: invoiceSummary,
        });
      },
    },
  },
});
