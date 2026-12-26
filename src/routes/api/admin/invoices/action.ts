import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authorizeAdminBearer } from "@/lib/backup.server";
import {
  buildPublicInvoiceUrl,
  ensureInvoiceShareToken,
  rejectBankTransferProof,
  sendInvoiceShareEmail,
  settleInvoicePayment,
} from "@/lib/payments.server";

const ActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("ensure_link"),
    invoiceId: z.string().uuid(),
  }),
  z.object({
    action: z.literal("send_invoice_link"),
    invoiceId: z.string().uuid(),
  }),
  z.object({
    action: z.literal("verify_bank_proof"),
    invoiceId: z.string().uuid(),
    proofId: z.string().min(4).max(64),
    amount: z.number().positive().optional(),
    reference: z.string().trim().max(120).optional(),
  }),
  z.object({
    action: z.literal("reject_bank_proof"),
    invoiceId: z.string().uuid(),
    proofId: z.string().min(4).max(64),
    reason: z.string().trim().max(240).optional(),
  }),
  z.object({
    action: z.literal("mark_paid"),
    invoiceId: z.string().uuid(),
    method: z.string().trim().min(2).max(60).optional(),
    reference: z.string().trim().max(120).optional(),
  }),
]);

function resolveRequestOrigin(request: Request): string {
  try {
    const url = new URL(request.url);
    const proto = request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
    const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host;
    return `${proto}://${host}`;
  } catch {
    return "https://www.aymo.digital";
  }
}

export const Route = createFileRoute("/api/admin/invoices/action")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
        }

        const parsed = ActionSchema.safeParse(raw);
        if (!parsed.success) {
          const msg = parsed.error.issues[0]?.message || "Invalid invoice action.";
          return Response.json({ ok: false, error: msg }, { status: 400 });
        }

        const origin = resolveRequestOrigin(request);

        if (parsed.data.action === "ensure_link") {
          const ensured = await ensureInvoiceShareToken(parsed.data.invoiceId);
          if (!ensured.ok || !ensured.token) {
            return Response.json({ ok: false, error: ensured.error || "Could not create link." }, { status: 400 });
          }
          return Response.json({
            ok: true,
            token: ensured.token,
            url: buildPublicInvoiceUrl(ensured.token, origin),
          });
        }

        if (parsed.data.action === "send_invoice_link") {
          const res = await sendInvoiceShareEmail({
            invoiceId: parsed.data.invoiceId,
            origin,
          });
          return Response.json(res, { status: res.ok ? 200 : 400 });
        }

        if (parsed.data.action === "verify_bank_proof") {
          const res = await settleInvoicePayment({
            invoiceId: parsed.data.invoiceId,
            ...(parsed.data.amount ? { amountPaid: parsed.data.amount } : {}),
            method: "Bank Transfer (Verified)",
            reference: parsed.data.reference || `proof:${parsed.data.proofId}`,
            actor: auth.email,
            origin,
            proofIdToVerify: parsed.data.proofId,
          });
          return Response.json(res, { status: res.ok ? 200 : 400 });
        }

        if (parsed.data.action === "reject_bank_proof") {
          const res = await rejectBankTransferProof({
            invoiceId: parsed.data.invoiceId,
            proofId: parsed.data.proofId,
            actor: auth.email,
            ...(parsed.data.reason ? { reason: parsed.data.reason } : {}),
          });
          return Response.json(res, { status: res.ok ? 200 : 400 });
        }

        const res = await settleInvoicePayment({
          invoiceId: parsed.data.invoiceId,
          method: parsed.data.method || "Manual / Admin Marked Paid",
          reference: parsed.data.reference || `admin:${Date.now()}`,
          actor: auth.email,
          origin,
        });
        return Response.json(res, { status: res.ok ? 200 : 400 });
      },
    },
  },
});
