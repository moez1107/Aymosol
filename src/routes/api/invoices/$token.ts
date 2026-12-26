import { createHash } from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  createStripeCheckoutSessionForInvoice,
  getPaymentRuntimeConfig,
  loadInvoiceByToken,
  recordBankTransferProof,
  sanitizeInvoiceForPublicView,
} from "@/lib/payments.server";

const TOKEN_RE = /^[A-Za-z0-9_-]{8,128}$/;

const ActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_stripe_session"),
  }),
  z.object({
    action: z.literal("submit_bank_proof"),
    reference: z.string().trim().min(3, "Enter your bank transfer reference / transaction ID.").max(120),
    payerName: z.string().trim().min(2, "Enter the sender / account holder name.").max(120),
    bankName: z.string().trim().min(2, "Enter the sending bank or app name (e.g. Wise, Meezan).").max(120),
    amount: z.coerce.number().positive("Enter a valid transfer amount.").max(10_000_000),
    note: z.string().trim().max(300).optional(),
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

export const Route = createFileRoute("/api/invoices/$token")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const token = (params.token ?? "").trim();
        if (!TOKEN_RE.test(token)) {
          return Response.json({ ok: false, error: "Invalid invoice link." }, { status: 400 });
        }
        if (!checkRate(request, "inv_get")) {
          return Response.json({ ok: false, error: "Too many requests." }, { status: 429 });
        }

        const loaded = await loadInvoiceByToken(token);
        if (!loaded.ok) {
          return Response.json({ ok: false, error: loaded.error }, { status: loaded.status });
        }

        const cfg = await getPaymentRuntimeConfig();
        return Response.json(
          {
            ok: true,
            invoice: sanitizeInvoiceForPublicView(loaded.invoice),
            payments: {
              stripeEnabled: cfg.stripeEnabled,
              bankDetails: cfg.bankDetails,
            },
          },
          { headers: { "cache-control": "no-store" } },
        );
      },

      POST: async ({ request, params }) => {
        const token = (params.token ?? "").trim();
        if (!TOKEN_RE.test(token)) {
          return Response.json({ ok: false, error: "Invalid invoice link." }, { status: 400 });
        }
        if (!checkRate(request, "inv_post")) {
          return Response.json({ ok: false, error: "Too many requests. Please wait a minute." }, { status: 429 });
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
        }

        const parsed = ActionSchema.safeParse(raw);
        if (!parsed.success) {
          const msg = parsed.error.issues[0]?.message || "Please check your submission.";
          return Response.json({ ok: false, error: msg }, { status: 400 });
        }

        const loaded = await loadInvoiceByToken(token);
        if (!loaded.ok) {
          return Response.json({ ok: false, error: loaded.error }, { status: loaded.status });
        }

        if (parsed.data.action === "create_stripe_session") {
          const origin = resolveRequestOrigin(request);
          const session = await createStripeCheckoutSessionForInvoice({
            invoice: loaded.invoice,
            origin,
          });
          if (!session.ok) {
            return Response.json({ ok: false, error: session.error }, { status: 400 });
          }
          return Response.json({ ok: true, url: session.url, sessionId: session.sessionId });
        }

        const proofRes = await recordBankTransferProof({
          invoice: loaded.invoice,
          reference: parsed.data.reference,
          payerName: parsed.data.payerName,
          bankName: parsed.data.bankName,
          amount: parsed.data.amount,
          ...(parsed.data.note ? { note: parsed.data.note } : {}),
        });

        if (!proofRes.ok) {
          return Response.json({ ok: false, error: proofRes.error }, { status: 500 });
        }

        return Response.json({ ok: true, proof: proofRes.entry });
      },
    },
  },
});
