import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Loader2,
  Printer,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";
import {
  InvoiceDocument,
  type InvoiceData,
} from "@/components/portal/InvoiceDocument";

export const Route = createFileRoute("/invoice/$token")({
  head: () => ({
    meta: [
      { title: "Invoice & Online Payment — AYMO DIGITAL" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PublicInvoicePage,
});

interface BankProofView {
  id: string;
  reference: string;
  payerName: string;
  bankName: string;
  amount: number;
  currency: string;
  submittedAt: string;
  status: "pending" | "verified" | "rejected";
  rejectionReason?: string;
}

interface PublicInvoiceResponse {
  ok: boolean;
  error?: string;
  invoice?: InvoiceData & {
    paid_at?: string | null;
    payment_method?: string | null;
    share_token?: string;
    bankProofs?: BankProofView[];
  };
  payments?: {
    stripeEnabled: boolean;
    bankDetails: string;
  };
}

function moneyLabel(amount: number, currency = "USD") {
  const code = (currency || "USD").toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: code,
      maximumFractionDigits: code === "JPY" ? 0 : 2,
    }).format(amount);
  } catch {
    return `${code} ${amount.toFixed(2)}`;
  }
}

function PublicInvoicePage() {
  const { token } = Route.useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [invoice, setInvoice] = useState<PublicInvoiceResponse["invoice"] | null>(null);
  const [stripeEnabled, setStripeEnabled] = useState(false);
  const [bankDetails, setBankDetails] = useState("");
  const [payingCard, setPayingCard] = useState(false);
  const [submittingProof, setSubmittingProof] = useState(false);
  const [showBankForm, setShowBankForm] = useState(false);
  const [paidBanner, setPaidBanner] = useState(false);

  const [proofForm, setProofForm] = useState({
    reference: "",
    payerName: "",
    bankName: "",
    amount: "",
    note: "",
  });

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch(`/api/invoices/${encodeURIComponent(token)}`);
      const data = (await resp.json().catch(() => ({}))) as PublicInvoiceResponse;
      if (!resp.ok || !data.ok || !data.invoice) {
        setError(data.error || "Invoice link could not be loaded.");
        setInvoice(null);
        return;
      }
      setInvoice(data.invoice);
      setStripeEnabled(Boolean(data.payments?.stripeEnabled));
      setBankDetails(data.payments?.bankDetails || "");
      const remaining = Math.max(
        0,
        Number(data.invoice.total || 0) - Number(data.invoice.amount_paid || 0),
      );
      setProofForm((prev) => ({
        ...prev,
        payerName: prev.payerName || data.invoice?.client_name || "",
        amount: prev.amount || (remaining > 0 ? String(remaining) : String(data.invoice?.total || "")),
      }));
    } catch {
      setError("Network error loading invoice.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
    if (typeof window !== "undefined") {
      const sp = new URLSearchParams(window.location.search);
      if (sp.get("paid") === "1") {
        setPaidBanner(true);
        // Re-check once after webhook settles
        const timer = window.setTimeout(() => void load(), 2500);
        return () => window.clearTimeout(timer);
      }
    }
    return undefined;
  }, [load]);

  async function startStripeCheckout() {
    setPayingCard(true);
    try {
      const resp = await fetch(`/api/invoices/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "create_stripe_session" }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        url?: string;
        error?: string;
      };
      if (!resp.ok || !data.ok || !data.url) {
        toast.error(data.error || "Could not launch card checkout.");
        return;
      }
      window.location.href = data.url;
    } catch {
      toast.error("Network error starting checkout.");
    } finally {
      setPayingCard(false);
    }
  }

  async function submitBankProof(e: React.FormEvent) {
    e.preventDefault();
    setSubmittingProof(true);
    try {
      const resp = await fetch(`/api/invoices/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "submit_bank_proof",
          reference: proofForm.reference.trim(),
          payerName: proofForm.payerName.trim(),
          bankName: proofForm.bankName.trim(),
          amount: Number(proofForm.amount || 0),
          note: proofForm.note.trim(),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        toast.error(data.error || "Could not submit bank transfer proof.");
        return;
      }
      toast.success("Transfer proof sent! Our team will verify and send your receipt.");
      setShowBankForm(false);
      setProofForm((prev) => ({ ...prev, reference: "", note: "" }));
      await load();
    } finally {
      setSubmittingProof(false);
    }
  }

  async function copyBankDetails() {
    try {
      await navigator.clipboard.writeText(bankDetails);
      toast.success("Bank details copied!");
    } catch {
      toast.error("Could not copy details.");
    }
  }

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f6f3ee]">
        <div className="flex items-center gap-2 text-sm font-semibold text-[#12344D]">
          <Loader2 className="h-5 w-5 animate-spin" />
          Loading invoice…
        </div>
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="grid min-h-screen place-items-center bg-[#f6f3ee] px-5">
        <div className="max-w-md rounded-2xl border border-black/10 bg-white p-8 text-center shadow-sm">
          <TriangleAlert className="mx-auto h-10 w-10 text-amber-600" />
          <h1 className="mt-4 font-display text-2xl font-bold text-[#12344D]">
            Invoice Unavailable
          </h1>
          <p className="mt-2 text-sm text-neutral-600">{error || "Invalid link."}</p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#12344D] px-5 py-2.5 text-sm font-semibold text-white"
          >
            <ArrowLeft className="h-4 w-4" /> Back to Aymo Digital
          </Link>
        </div>
      </div>
    );
  }

  const currency = invoice.currency || "USD";
  const remaining = Math.max(0, Number(invoice.total || 0) - Number(invoice.amount_paid || 0));
  const isPaid = remaining <= 0.01 || invoice.status === "paid";
  const bankProofs = invoice.bankProofs || [];
  const hasPendingProof = bankProofs.some((p) => p.status === "pending");

  return (
    <div className="min-h-screen bg-[#f4f1ec] pb-16 print:bg-white print:pb-0">
      {/* Top Action Bar (hidden on print) */}
      <header className="sticky top-0 z-30 border-b border-black/10 bg-white/90 backdrop-blur-md print:hidden">
        <div className="mx-auto flex max-w-[960px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="grid h-9 w-9 place-items-center rounded-xl border border-black/10 text-[#12344D] hover:bg-neutral-100"
              aria-label="Home"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <p className="text-sm font-bold text-[#12344D]">
                Invoice #{invoice.number}
              </p>
              <p className="text-xs text-neutral-500">
                {isPaid
                  ? "Paid in full — Official PDF Receipt"
                  : `Balance due: ${moneyLabel(remaining, currency)}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-black/15 bg-white px-3.5 py-2 text-xs font-semibold text-[#12344D] hover:bg-neutral-50"
            >
              <Printer className="h-3.5 w-3.5" />
              {isPaid ? "Print / PDF Receipt" : "Print / PDF"}
            </button>
            {!isPaid && stripeEnabled && (
              <button
                type="button"
                onClick={() => void startStripeCheckout()}
                disabled={payingCard}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#12344D] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1a496b] disabled:opacity-60"
              >
                {payingCard ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CreditCard className="h-3.5 w-3.5" />
                )}
                Pay {moneyLabel(remaining, currency)}
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Payment Panel (hidden when printing) */}
      <div className="mx-auto max-w-[850px] px-4 pt-6 print:hidden space-y-4">
        {(isPaid || paidBanner) && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="text-sm font-bold">
                  {isPaid
                    ? "Payment Confirmed — Thank You!"
                    : "Payment Received — Confirming Receipt…"}
                </p>
                <p className="mt-0.5 text-xs text-emerald-800">
                  {isPaid
                    ? `Paid${invoice.payment_method ? ` via ${invoice.payment_method}` : ""}${invoice.paid_at ? ` on ${new Date(invoice.paid_at).toLocaleDateString()}` : ""}. Use “Print / PDF Receipt” above for your accounting copy.`
                    : "Stripe is confirming your payment. This page updates automatically in a moment."}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              Save PDF Receipt
            </button>
          </div>
        )}

        {!isPaid && (
          <section className="rounded-2xl border border-black/10 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-emerald-600" />
                  <h2 className="text-sm font-bold text-[#12344D]">
                    Complete Payment ({moneyLabel(remaining, currency)})
                  </h2>
                </div>
                <p className="mt-1 text-xs text-neutral-500">
                  Choose instant card checkout or submit a bank transfer reference for verification.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {stripeEnabled && (
                  <button
                    type="button"
                    onClick={() => void startStripeCheckout()}
                    disabled={payingCard}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#12344D] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#1a496b] disabled:opacity-60"
                  >
                    {payingCard ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CreditCard className="h-3.5 w-3.5" />
                    )}
                    Pay Online with Card (Stripe)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setShowBankForm((v) => !v)}
                  className="inline-flex items-center gap-2 rounded-xl border border-black/15 bg-neutral-50 px-4 py-2.5 text-xs font-semibold text-[#12344D] hover:bg-neutral-100"
                >
                  <Building2 className="h-3.5 w-3.5" />
                  {showBankForm ? "Hide Bank Transfer" : "Pay by Bank Transfer"}
                </button>
              </div>
            </div>

            {hasPendingProof && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                <Clock className="h-4 w-4 shrink-0 text-amber-600" />
                <span>
                  We received your bank transfer proof. Our billing desk is verifying it and will email your receipt automatically.
                </span>
              </div>
            )}

            {showBankForm && (
              <div className="mt-4 space-y-4 border-t border-black/10 pt-4">
                {bankDetails && (
                  <div className="rounded-xl border border-black/10 bg-neutral-50 p-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-600">
                        Bank Transfer Instructions
                      </span>
                      <button
                        type="button"
                        onClick={() => void copyBankDetails()}
                        className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1 text-[11px] font-semibold text-[#12344D] border border-black/10 hover:bg-neutral-100"
                      >
                        <Copy className="h-3 w-3" /> Copy
                      </button>
                    </div>
                    <pre className="mt-2 whitespace-pre-wrap font-mono text-xs leading-relaxed text-neutral-800">
                      {bankDetails}
                    </pre>
                  </div>
                )}

                <form onSubmit={submitBankProof} className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
                      Transaction / Reference ID *
                    </label>
                    <input
                      required
                      value={proofForm.reference}
                      onChange={(e) => setProofForm((p) => ({ ...p, reference: e.target.value }))}
                      placeholder="e.g. TXN-98431277"
                      className="mt-1 w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs outline-none focus:border-[#12344D]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
                      Sending Bank / App *
                    </label>
                    <input
                      required
                      value={proofForm.bankName}
                      onChange={(e) => setProofForm((p) => ({ ...p, bankName: e.target.value }))}
                      placeholder="e.g. Wise, Meezan, HSBC"
                      className="mt-1 w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs outline-none focus:border-[#12344D]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
                      Sender Account Name *
                    </label>
                    <input
                      required
                      value={proofForm.payerName}
                      onChange={(e) => setProofForm((p) => ({ ...p, payerName: e.target.value }))}
                      placeholder="Account holder name"
                      className="mt-1 w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs outline-none focus:border-[#12344D]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
                      Amount Sent ({currency}) *
                    </label>
                    <input
                      required
                      type="number"
                      step="0.01"
                      min="0.01"
                      value={proofForm.amount}
                      onChange={(e) => setProofForm((p) => ({ ...p, amount: e.target.value }))}
                      className="mt-1 w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs outline-none focus:border-[#12344D]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[11px] font-semibold uppercase tracking-wide text-neutral-600">
                      Optional Note
                    </label>
                    <input
                      value={proofForm.note}
                      onChange={(e) => setProofForm((p) => ({ ...p, note: e.target.value }))}
                      placeholder="Any transfer note or screenshot reference"
                      className="mt-1 w-full rounded-xl border border-black/15 bg-white px-3 py-2 text-xs outline-none focus:border-[#12344D]"
                    />
                  </div>
                  <div className="sm:col-span-2 flex justify-end">
                    <button
                      type="submit"
                      disabled={submittingProof}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#12344D] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#1a496b] disabled:opacity-60"
                    >
                      {submittingProof && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                      Submit Bank Proof for Verification
                    </button>
                  </div>
                </form>
              </div>
            )}

            {bankProofs.length > 0 && (
              <div className="mt-4 space-y-2 border-t border-black/10 pt-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-neutral-500">
                  Submitted Transfer Proofs
                </p>
                {bankProofs.map((proof) => (
                  <div
                    key={proof.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-black/10 bg-neutral-50 px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-[#12344D]">{proof.bankName}</span> ·{" "}
                      <span className="font-mono text-neutral-700">{proof.reference}</span> ·{" "}
                      <span>{moneyLabel(proof.amount, proof.currency)}</span>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        proof.status === "verified"
                          ? "bg-emerald-100 text-emerald-700"
                          : proof.status === "rejected"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {proof.status}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>

      {/* Printable Official Invoice / Receipt Document */}
      <div className="mx-auto mt-6 max-w-[850px] px-4 print:mt-0 print:px-0">
        <InvoiceDocument invoice={invoice} />
      </div>
    </div>
  );
}
