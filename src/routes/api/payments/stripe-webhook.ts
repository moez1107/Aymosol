import { createFileRoute } from "@tanstack/react-router";
import { verifyStripeWebhookSignature } from "@/lib/payments-crypto.server";
import { ZERO_DECIMAL_CURRENCIES } from "@/lib/payments-helpers";
import { getPaymentRuntimeConfig, settleInvoicePayment } from "@/lib/payments.server";

export const Route = createFileRoute("/api/payments/stripe-webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const cfg = await getPaymentRuntimeConfig();
        if (!cfg.stripeWebhookSecret) {
          return Response.json(
            { ok: false, error: "Stripe webhook secret is not configured." },
            { status: 503 },
          );
        }

        const signatureHeader = request.headers.get("stripe-signature");
        const rawBody = await request.text();
        const check = verifyStripeWebhookSignature(
          rawBody,
          signatureHeader,
          cfg.stripeWebhookSecret,
        );

        if (!check.valid) {
          return Response.json(
            { ok: false, error: `Invalid Stripe signature (${check.reason}).` },
            { status: 400 },
          );
        }

        let event: {
          type?: string;
          id?: string;
          data?: {
            object?: {
              id?: string;
              payment_status?: string;
              amount_total?: number;
              currency?: string;
              payment_intent?: string;
              metadata?: Record<string, string>;
            };
          };
        };

        try {
          event = JSON.parse(rawBody);
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON payload." }, { status: 400 });
        }

        if (event.type === "checkout.session.completed") {
          const session = event.data?.object;
          const invoiceId = session?.metadata?.["invoice_id"];
          if (!invoiceId || session?.payment_status !== "paid") {
            return Response.json({ ok: true, ignored: true });
          }

          const currency = (session.currency || "USD").toUpperCase();
          const rawAmount = Number(session.amount_total || 0);
          const amountPaid = ZERO_DECIMAL_CURRENCIES.has(currency)
            ? rawAmount
            : rawAmount / 100;

          const settle = await settleInvoicePayment({
            invoiceId,
            ...(amountPaid > 0 ? { amountPaid } : {}),
            method: "Stripe (Card)",
            reference: String(session.payment_intent || session.id || event.id || "stripe"),
            actor: "stripe_webhook",
          });

          if (!settle.ok) {
            return Response.json({ ok: false, error: settle.error }, { status: 500 });
          }

          return Response.json({
            ok: true,
            settled: !settle.alreadyPaid,
            alreadyPaid: settle.alreadyPaid,
            invoiceId,
          });
        }

        return Response.json({ ok: true, ignored: true, type: event.type || "unknown" });
      },
    },
  },
});
