import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  FileSignature,
  Loader2,
  Printer,
  ReceiptText,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { formatMoneySymbol, type ProposalLineItem } from "@/lib/proposal-helpers";

export const Route = createFileRoute("/proposal/$token")({
  ssr: false,
  head: () => ({
    meta: [
      { title: "Proposal Review & E-Signature — AYMO DIGITAL" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: PublicProposalPage,
});

interface ProposalViewData {
  id: string;
  title: string;
  clientName: string;
  clientEmail: string | null;
  currency: string;
  items: ProposalLineItem[];
  subtotal: number;
  discount: number;
  total: number;
  notes: string;
  status: string;
  validUntil: string | null;
  expired: boolean;
  viewedAt: string | null;
  acceptedAt: string | null;
  createdAt: string;
  signature: {
    signerName: string | null;
    signatureHash: string | null;
    signedAt: string | null;
  } | null;
  invoice: {
    id: string;
    number: string;
    currency: string;
    total: number;
    amountPaid: number;
    status: string;
    dueDate: string | null;
    createdAt: string;
  } | null;
}

function StatusBadge({ status, expired }: { status: string; expired: boolean }) {
  if (status === "accepted") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800 border border-emerald-200">
        <CheckCircle2 className="h-3.5 w-3.5" /> Accepted &amp; E-Signed
      </span>
    );
  }
  if (status === "declined") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 px-3 py-1 text-xs font-bold text-red-700 border border-red-200">
        <XCircle className="h-3.5 w-3.5" /> Declined
      </span>
    );
  }
  if (expired) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 border border-amber-200">
        <AlertCircle className="h-3.5 w-3.5" /> Expired
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 border border-indigo-200">
      <Clock className="h-3.5 w-3.5" /> Ready for Review ({status})
    </span>
  );
}

function PublicProposalPage() {
  const { token } = Route.useParams();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<ProposalViewData | null>(null);

  const [signerName, setSignerName] = useState("");
  const [signerEmail, setSignerEmail] = useState("");
  const [note, setNote] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [showDecline, setShowDecline] = useState(false);
  const [declineReason, setDeclineReason] = useState("");
  const [declining, setDeclining] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch(`/api/proposals/${encodeURIComponent(token)}`, {
        cache: "no-store",
      });
      const json = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        proposal?: ProposalViewData;
        error?: string;
      };
      if (!resp.ok || !json.ok || !json.proposal) {
        setError(json.error || "This proposal link could not be loaded.");
        setProposal(null);
        return;
      }
      setProposal(json.proposal);
      setSignerName((prev) => prev || json.proposal!.clientName || "");
      setSignerEmail((prev) => prev || json.proposal!.clientEmail || "");
    } catch {
      setError("Network error loading proposal. Please refresh and try again.");
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleAccept(e: FormEvent) {
    e.preventDefault();
    if (!proposal || !agreed) {
      toast.error("Please confirm acceptance of the scope and terms first.");
      return;
    }
    setSubmitting(true);
    try {
      const resp = await fetch(`/api/proposals/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "accept",
          signerName: signerName.trim(),
          signerEmail: signerEmail.trim(),
          note: note.trim() || undefined,
          agreedToTerms: true,
        }),
      });
      const json = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!resp.ok || !json.ok) {
        toast.error(json.error || "Could not complete signature.");
        return;
      }
      toast.success("Proposal accepted and E-signed! Your confirmation & invoice are ready.");
      await load();
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDecline(e: FormEvent) {
    e.preventDefault();
    setDeclining(true);
    try {
      const resp = await fetch(`/api/proposals/${encodeURIComponent(token)}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "decline",
          reason: declineReason.trim() || undefined,
        }),
      });
      const json = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok || !json.ok) {
        toast.error(json.error || "Could not decline proposal.");
        return;
      }
      toast.success("Proposal response recorded.");
      setShowDecline(false);
      await load();
    } finally {
      setDeclining(false);
    }
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-[#faf8f5] grid place-items-center p-6">
        <div className="flex flex-col items-center gap-3 text-[#261a14]/70">
          <Loader2 className="h-7 w-7 animate-spin text-indigo-600" />
          <p className="text-sm font-medium">Loading proposal…</p>
        </div>
      </main>
    );
  }

  if (error || !proposal) {
    return (
      <main className="min-h-screen bg-[#faf8f5] grid place-items-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-[#e5e0d8] bg-white p-8 text-center shadow-sm">
          <AlertCircle className="h-10 w-10 text-amber-600 mx-auto" />
          <h1 className="mt-4 font-display text-xl font-bold text-[#261a14]">Proposal Unavailable</h1>
          <p className="mt-2 text-sm text-[#5c4d44]">{error || "This proposal link is invalid or expired."}</p>
          <a
            href="/"
            className="mt-6 inline-flex items-center justify-center rounded-full bg-[#261a14] px-6 py-2.5 text-xs font-bold text-white"
          >
            Back to AYMO DIGITAL
          </a>
        </div>
      </main>
    );
  }

  const canSign = proposal.status !== "accepted" && proposal.status !== "declined" && !proposal.expired;

  return (
    <main className="min-h-screen bg-[#faf8f5] py-8 px-4 sm:px-6 print:bg-white print:p-0">
      <div className="mx-auto max-w-4xl space-y-6">
        {/* Top Action Bar (hidden on print) */}
        <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
          <a href="/" className="inline-flex items-center gap-2.5 text-[#261a14]">
            <img src="/aymo-logo.webp" alt="" width={36} height={40} className="h-9 w-auto object-contain" />
            <span className="font-display text-base font-extrabold tracking-tight">
              AYMO <span className="text-indigo-600">DIGITAL</span>
            </span>
          </a>

          <div className="flex items-center gap-2">
            <StatusBadge status={proposal.status} expired={proposal.expired} />
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#d6cfc4] bg-white px-4 py-2 text-xs font-bold text-[#261a14] hover:bg-[#f2ede6] transition-colors"
            >
              <Printer className="h-3.5 w-3.5" /> Print / Save PDF
            </button>
          </div>
        </div>

        {/* Printable Proposal Document */}
        <article className="rounded-3xl border border-[#e5e0d8] bg-white p-6 sm:p-10 shadow-sm print:border-0 print:shadow-none print:rounded-none">
          <header className="flex flex-wrap items-start justify-between gap-6 border-b border-[#ece6dd] pb-8">
            <div className="space-y-2">
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-indigo-600">
                Official Commercial Proposal
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#261a14] leading-tight">
                {proposal.title}
              </h1>
              <p className="text-sm text-[#5c4d44]">
                Prepared for <strong className="text-[#261a14]">{proposal.clientName}</strong>
                {proposal.clientEmail ? ` · ${proposal.clientEmail}` : ""}
              </p>
            </div>

            <div className="rounded-2xl border border-[#ece6dd] bg-[#faf8f5] p-4 text-xs space-y-1.5 min-w-[210px]">
              <div className="flex justify-between gap-4">
                <span className="text-[#7c6d63]">Issued</span>
                <span className="font-semibold text-[#261a14]">
                  {new Date(proposal.createdAt).toLocaleDateString()}
                </span>
              </div>
              {proposal.validUntil && (
                <div className="flex justify-between gap-4">
                  <span className="text-[#7c6d63]">Valid Until</span>
                  <span className={`font-semibold ${proposal.expired ? "text-red-600" : "text-[#261a14]"}`}>
                    {proposal.validUntil}
                  </span>
                </div>
              )}
              <div className="flex justify-between gap-4 pt-1 border-t border-[#e5e0d8]">
                <span className="text-[#7c6d63] font-semibold">Total</span>
                <span className="font-extrabold text-[#261a14]">
                  {formatMoneySymbol(proposal.currency, proposal.total)}
                </span>
              </div>
            </div>
          </header>

          {/* Line Items */}
          <section className="py-8">
            <h2 className="text-xs font-extrabold uppercase tracking-widest text-[#7c6d63] mb-4">
              Scope &amp; Investment Breakdown
            </h2>
            <div className="overflow-x-auto rounded-2xl border border-[#ece6dd]">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#faf8f5] text-[11px] font-bold uppercase tracking-wider text-[#7c6d63]">
                  <tr>
                    <th className="py-3 px-4">Deliverable / Item</th>
                    <th className="py-3 px-4 text-right">Qty</th>
                    <th className="py-3 px-4 text-right">Unit Price</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#f0ebe3]">
                  {proposal.items.length === 0 ? (
                    <tr>
                      <td className="py-4 px-4 font-semibold text-[#261a14]">{proposal.title}</td>
                      <td className="py-4 px-4 text-right">1</td>
                      <td className="py-4 px-4 text-right">
                        {formatMoneySymbol(proposal.currency, proposal.total)}
                      </td>
                      <td className="py-4 px-4 text-right font-bold">
                        {formatMoneySymbol(proposal.currency, proposal.total)}
                      </td>
                    </tr>
                  ) : (
                    proposal.items.map((item, idx) => (
                      <tr key={`${item.name}-${idx}`}>
                        <td className="py-4 px-4 align-top">
                          <p className="font-semibold text-[#261a14]">{item.name}</p>
                          {item.detail && (
                            <p className="mt-1 text-xs text-[#6d5f56] leading-relaxed">{item.detail}</p>
                          )}
                        </td>
                        <td className="py-4 px-4 text-right align-top text-[#5c4d44]">{item.qty}</td>
                        <td className="py-4 px-4 text-right align-top text-[#5c4d44]">
                          {formatMoneySymbol(proposal.currency, item.price)}
                        </td>
                        <td className="py-4 px-4 text-right align-top font-semibold text-[#261a14]">
                          {formatMoneySymbol(proposal.currency, item.lineTotal)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="mt-6 flex justify-end">
              <div className="w-full max-w-xs space-y-2 text-sm">
                <div className="flex justify-between text-[#5c4d44]">
                  <span>Subtotal</span>
                  <span>{formatMoneySymbol(proposal.currency, proposal.subtotal)}</span>
                </div>
                {proposal.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span>-{formatMoneySymbol(proposal.currency, proposal.discount)}</span>
                  </div>
                )}
                <div className="flex justify-between border-t border-[#e5e0d8] pt-3 text-base font-extrabold text-[#261a14]">
                  <span>Total Investment</span>
                  <span>{formatMoneySymbol(proposal.currency, proposal.total)}</span>
                </div>
              </div>
            </div>
          </section>

          {/* Notes & Terms */}
          {proposal.notes && (
            <section className="border-t border-[#ece6dd] py-6">
              <h2 className="text-xs font-extrabold uppercase tracking-widest text-[#7c6d63] mb-3">
                Notes &amp; Terms
              </h2>
              <p className="whitespace-pre-line text-sm leading-7 text-[#4a3e36]">
                {proposal.notes}
              </p>
            </section>
          )}

          {/* Signed Certificate */}
          {proposal.status === "accepted" && (
            <section className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 space-y-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="h-6 w-6 text-emerald-700 shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-display text-base font-bold text-emerald-900">
                    Accepted &amp; Cryptographically E-Signed
                  </h3>
                  <p className="mt-1 text-xs text-emerald-800/90">
                    Signed by <strong>{proposal.signature?.signerName || proposal.clientName}</strong> on{" "}
                    {proposal.signature?.signedAt || proposal.acceptedAt
                      ? new Date(proposal.signature?.signedAt || proposal.acceptedAt || "").toLocaleString()
                      : "Verified"}
                  </p>
                  {proposal.signature?.signatureHash && (
                    <p className="mt-2 font-mono text-[11px] break-all text-emerald-900/80">
                      SHA-256 Receipt: {proposal.signature.signatureHash}
                    </p>
                  )}
                </div>
              </div>

              {proposal.invoice && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-white p-4">
                  <div className="flex items-center gap-3">
                    <ReceiptText className="h-5 w-5 text-indigo-600" />
                    <div>
                      <p className="text-sm font-bold text-[#261a14]">
                        Invoice {proposal.invoice.number} Generated
                      </p>
                      <p className="text-xs text-[#6d5f56]">
                        {formatMoneySymbol(proposal.invoice.currency, proposal.invoice.total)}
                        {proposal.invoice.dueDate ? ` · Due ${proposal.invoice.dueDate}` : ""}
                      </p>
                    </div>
                  </div>
                  <a
                    href="/clients/billing"
                    className="print:hidden inline-flex items-center gap-1.5 rounded-full bg-[#261a14] px-4 py-2 text-xs font-bold text-white"
                  >
                    Open Billing Portal
                  </a>
                </div>
              )}
            </section>
          )}
        </article>

        {/* Interactive E-Signature Panel (hidden when printing or already decided) */}
        {canSign && (
          <section className="rounded-3xl border border-[#e5e0d8] bg-white p-6 sm:p-8 shadow-sm print:hidden">
            <div className="flex items-center gap-2.5 mb-4">
              <FileSignature className="h-5 w-5 text-indigo-600" />
              <h2 className="font-display text-lg font-extrabold text-[#261a14]">
                Accept &amp; E-Sign Proposal
              </h2>
            </div>

            <form onSubmit={handleAccept} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block space-y-1.5 text-xs font-bold text-[#4a3e36]">
                  <span>Full Legal Name *</span>
                  <input
                    required
                    value={signerName}
                    onChange={(e) => setSignerName(e.target.value)}
                    placeholder="Type your full name to sign"
                    className="w-full rounded-xl border border-[#ddd5c9] bg-[#faf8f5] px-4 py-3 text-sm font-normal text-[#261a14] outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </label>
                <label className="block space-y-1.5 text-xs font-bold text-[#4a3e36]">
                  <span>Confirmation Email</span>
                  <input
                    type="email"
                    value={signerEmail}
                    onChange={(e) => setSignerEmail(e.target.value)}
                    placeholder="you@company.com"
                    className="w-full rounded-xl border border-[#ddd5c9] bg-[#faf8f5] px-4 py-3 text-sm font-normal text-[#261a14] outline-none focus:border-indigo-500 focus:bg-white"
                  />
                </label>
              </div>

              {signerName.trim() && (
                <div className="rounded-2xl border border-dashed border-[#c8bfb0] bg-[#faf8f5] px-5 py-4">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#7c6d63]">
                    Electronic Signature Preview
                  </p>
                  <p className="mt-1 font-serif italic text-2xl text-[#261a14]">
                    {signerName.trim()}
                  </p>
                </div>
              )}

              <label className="block space-y-1.5 text-xs font-bold text-[#4a3e36]">
                <span>Optional Note / Kickoff Preference</span>
                <textarea
                  rows={2}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Share any kickoff date preference or PO reference…"
                  className="w-full rounded-xl border border-[#ddd5c9] bg-[#faf8f5] px-4 py-2.5 text-sm font-normal text-[#261a14] outline-none focus:border-indigo-500 focus:bg-white"
                />
              </label>

              <label className="flex items-start gap-2.5 text-xs text-[#4a3e36] cursor-pointer">
                <input
                  type="checkbox"
                  checked={agreed}
                  onChange={(e) => setAgreed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[#c8bfb0] accent-indigo-600"
                />
                <span>
                  I confirm that I am authorized to accept this proposal for{" "}
                  <strong>{formatMoneySymbol(proposal.currency, proposal.total)}</strong> and agree to proceed under the stated scope and terms. An invoice will be automatically generated upon acceptance.
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowDecline((v) => !v)}
                  className="text-xs font-semibold text-[#7c6d63] hover:text-red-600 transition-colors"
                >
                  Need changes or want to decline?
                </button>

                <button
                  type="submit"
                  disabled={submitting || !agreed || !signerName.trim()}
                  className="inline-flex items-center gap-2 rounded-full bg-[#261a14] px-6 py-3 text-sm font-bold text-white hover:bg-[#3a2a22] disabled:opacity-50 transition-colors shadow-sm"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Accept &amp; Sign Proposal
                </button>
              </div>
            </form>

            {showDecline && (
              <form onSubmit={handleDecline} className="mt-6 border-t border-[#ece6dd] pt-5 space-y-3">
                <p className="text-xs font-bold text-[#261a14]">Decline with Feedback</p>
                <textarea
                  rows={2}
                  value={declineReason}
                  onChange={(e) => setDeclineReason(e.target.value)}
                  placeholder="Let us know what to adjust (budget, timeline, scope)…"
                  className="w-full rounded-xl border border-[#ddd5c9] bg-[#faf8f5] px-4 py-2.5 text-sm outline-none focus:border-red-400"
                />
                <button
                  type="submit"
                  disabled={declining}
                  className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-red-700 hover:bg-red-100"
                >
                  {declining && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Confirm Decline
                </button>
              </form>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
