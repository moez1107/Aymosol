import { createFileRoute, Link } from "@tanstack/react-router";
import { CrudTable } from "@/components/admin/CrudTable";
import { useCallback, useEffect, useState } from "react";
import { InvoiceModal } from "@/components/portal/InvoiceModal";
import { type InvoiceData } from "@/components/portal/InvoiceDocument";
import {
  CheckCircle2,
  Copy,
  Eye,
  KeyRound,
  Loader2,
  Mail,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/legacy-client";
import { adminAuthedFetch } from "@/lib/admin-auth-fetch";
import { parseBankProofEntries, type BankProofEntry } from "@/lib/payments-helpers";

export const Route = createFileRoute("/_authenticated/admin/invoices")({
  component: AdminInvoicesPage,
});

interface PendingProofRow {
  invoiceId: string;
  invoiceNumber: string;
  clientName: string;
  proof: BankProofEntry;
}

function AdminInvoicesPage() {
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceData | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [pendingProofs, setPendingProofs] = useState<PendingProofRow[]>([]);

  const loadPendingProofs = useCallback(async () => {
    const { data } = await supabase
      .from("invoices")
      .select("id, number, client_name, notes")
      .order("updated_at", { ascending: false })
      .limit(100);
    if (!Array.isArray(data)) return;
    const found: PendingProofRow[] = [];
    for (const row of data) {
      const entries = parseBankProofEntries(row.notes ? String(row.notes) : "");
      for (const proof of entries) {
        if (proof.status === "pending") {
          found.push({
            invoiceId: String(row.id),
            invoiceNumber: String(row.number || "INV"),
            clientName: String(row.client_name || "Client"),
            proof,
          });
        }
      }
    }
    setPendingProofs(found);
  }, []);

  useEffect(() => {
    void loadPendingProofs();
  }, [loadPendingProofs]);

  async function copyPayLink(invoiceId: string) {
    setBusyId(`copy:${invoiceId}`);
    try {
      const resp = await adminAuthedFetch("/api/admin/invoices/action", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "ensure_link", invoiceId }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        url?: string;
        error?: string;
      };
      if (!resp.ok || !data.ok || !data.url) {
        toast.error(data.error || "Could not create payment link.");
        return;
      }
      await navigator.clipboard.writeText(data.url);
      toast.success("Public payment link copied!");
    } catch {
      toast.error("Could not copy payment link.");
    } finally {
      setBusyId(null);
    }
  }

  async function sendInvoiceEmail(invoiceId: string) {
    setBusyId(`send:${invoiceId}`);
    try {
      const resp = await adminAuthedFetch("/api/admin/invoices/action", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "send_invoice_link", invoiceId }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        toast.error(data.error || "Could not send invoice email.");
        return;
      }
      toast.success("Invoice payment link emailed to client!");
    } finally {
      setBusyId(null);
    }
  }

  async function reviewProof(
    row: PendingProofRow,
    action: "verify_bank_proof" | "reject_bank_proof",
  ) {
    setBusyId(`proof:${row.proof.id}`);
    try {
      const resp = await adminAuthedFetch("/api/admin/invoices/action", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(
          action === "verify_bank_proof"
            ? {
                action,
                invoiceId: row.invoiceId,
                proofId: row.proof.id,
                amount: row.proof.amount,
                reference: row.proof.reference,
              }
            : {
                action,
                invoiceId: row.invoiceId,
                proofId: row.proof.id,
                reason: "Could not locate transfer reference in bank statement.",
              },
        ),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        toast.error(data.error || "Action failed.");
        return;
      }
      toast.success(
        action === "verify_bank_proof"
          ? `Invoice #${row.invoiceNumber} marked PAID, kickoff & PDF receipt sent!`
          : `Proof rejected for #${row.invoiceNumber}.`,
      );
      await loadPendingProofs();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-espresso/10 bg-white/70 px-4 py-3 text-xs backdrop-blur-md">
        <span className="text-espresso/75">
          Every invoice supports <strong>Stripe Checkout</strong>, <strong>Bank Transfer Proof</strong>, and auto-emailed <strong>PDF Receipts</strong>.
        </span>
        <Link
          to="/admin/integrations"
          className="inline-flex items-center gap-1.5 rounded-lg border border-espresso/15 bg-white px-3 py-1.5 font-semibold text-espresso hover:bg-cream"
        >
          <KeyRound className="h-3.5 w-3.5" /> Configure Stripe &amp; Bank Details
        </Link>
      </div>

      {pendingProofs.length > 0 && (
        <section className="rounded-2xl border border-amber-300/70 bg-amber-50/90 p-4 space-y-3">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-900">
            Pending Bank Transfer Proofs ({pendingProofs.length})
          </p>
          <div className="space-y-2">
            {pendingProofs.map((item) => {
              const busy = busyId === `proof:${item.proof.id}`;
              return (
                <div
                  key={`${item.invoiceId}:${item.proof.id}`}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-white px-4 py-3 text-xs"
                >
                  <div>
                    <p className="font-bold text-espresso">
                      #{item.invoiceNumber} · {item.clientName} — {item.proof.currency}{" "}
                      {item.proof.amount.toLocaleString()}
                    </p>
                    <p className="mt-0.5 text-espresso/65">
                      {item.proof.bankName} · Ref:{" "}
                      <code className="font-mono font-semibold text-espresso">
                        {item.proof.reference}
                      </code>{" "}
                      · Sender: {item.proof.payerName}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void reviewProof(item, "verify_bank_proof")}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      )}
                      Verify &amp; Send Receipt
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void reviewProof(item, "reject_bank_proof")}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Reject
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      <CrudTable
        table="invoices"
        title="Invoices"
        orderBy={{ column: "created_at", ascending: false }}
        defaults={{
          status: "draft",
          currency: "USD",
          subtotal: 0,
          tax: 0,
          total: 0,
          amount_paid: 0,
          items: [{ name: "Professional Consultation & Engineering", hours: 1, price: 500 }],
        }}
        fields={[
          { section: "Invoice Details", name: "number", label: "Invoice number", type: "text", required: true, placeholder: "AM-INV-1001" },
          { name: "client_name", label: "Client name / Contact", type: "text", required: true },
          { name: "client_email", label: "Client email", type: "text" },
          { name: "currency", label: "Currency", type: "select", options: ["USD", "PKR", "EUR", "GBP", "AED"] },
          {
            name: "items",
            label: "Line items",
            type: "repeater",
            itemLabel: "Line Item",
            subFields: [
              { name: "name", label: "Description / Task", type: "text" },
              { name: "hours", label: "Hours / Qty", type: "number" },
              { name: "price", label: "Unit Price", type: "number" },
            ],
          },
          { name: "subtotal", label: "Subtotal", type: "number" },
          { name: "tax", label: "Tax Amount", type: "number" },
          { name: "total", label: "Total Amount", type: "number" },
          { name: "amount_paid", label: "Amount paid", type: "number" },
          { name: "status", label: "Status", type: "select", options: ["draft", "sent", "partial", "paid", "overdue", "void"] },
          { name: "due_date", label: "Due Date", type: "text", placeholder: "YYYY-MM-DD" },
          { name: "notes", label: "Invoice Notes / Terms", type: "textarea" },
        ]}
        listColumns={[
          { key: "number", label: "Invoice #" },
          { key: "client_name", label: "Client" },
          { key: "total", label: "Total", render: (r) => `${r["currency"] || "USD"} ${Number(r["total"] ?? 0).toLocaleString()}` },
          { key: "amount_paid", label: "Paid", render: (r) => `${r["currency"] || "USD"} ${Number(r["amount_paid"] ?? 0).toLocaleString()}` },
          {
            key: "status",
            label: "Status",
            render: (r) => {
              const s = String(r["status"] || "draft");
              const isPaid = s === "paid";
              return (
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                    isPaid ? "bg-emerald-100 text-emerald-700" : s === "overdue" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"
                  }`}
                >
                  {s}
                </span>
              );
            },
          },
          {
            key: "preview",
            label: "Actions",
            render: (r) => {
              const id = String(r["id"]);
              return (
                <div className="flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedInvoice({
                        id,
                        number: String(r["number"] || "AM-INV"),
                        client_name: String(r["client_name"] || "Client"),
                        client_email: r["client_email"] ? String(r["client_email"]) : null,
                        currency: String(r["currency"] || "USD"),
                        // eslint-disable-next-line @typescript-eslint/no-explicit-any
                        items: Array.isArray(r["items"]) ? (r["items"] as any) : null,
                        subtotal: r["subtotal"] ? Number(r["subtotal"]) : undefined,
                        tax: r["tax"] ? Number(r["tax"]) : undefined,
                        total: Number(r["total"] || 0),
                        amount_paid: Number(r["amount_paid"] || 0),
                        status: String(r["status"] || "draft"),
                        due_date: r["due_date"] ? String(r["due_date"]) : null,
                        notes: r["notes"] ? String(r["notes"]) : null,
                        created_at: r["created_at"] ? String(r["created_at"]) : undefined,
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/5 px-2.5 py-1 text-[11px] font-bold text-primary hover:bg-primary hover:text-primary-foreground transition-all"
                  >
                    <Eye className="h-3 w-3" /> Preview
                  </button>
                  <button
                    type="button"
                    disabled={busyId === `copy:${id}`}
                    onClick={() => void copyPayLink(id)}
                    className="inline-flex items-center gap-1 rounded-full border border-espresso/20 bg-white px-2.5 py-1 text-[11px] font-bold text-espresso hover:bg-cream disabled:opacity-60"
                  >
                    {busyId === `copy:${id}` ? <Loader2 className="h-3 w-3 animate-spin" /> : <Copy className="h-3 w-3" />}
                    Pay Link
                  </button>
                  <button
                    type="button"
                    disabled={busyId === `send:${id}`}
                    onClick={() => void sendInvoiceEmail(id)}
                    className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-800 hover:bg-emerald-100 disabled:opacity-60"
                  >
                    {busyId === `send:${id}` ? <Loader2 className="h-3 w-3 animate-spin" /> : <Mail className="h-3 w-3" />}
                    Send
                  </button>
                </div>
              );
            },
          },
        ]}
      />

      {/* Official Pixel-by-Pixel Invoice Modal */}
      {selectedInvoice && (
        <InvoiceModal
          invoice={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
        />
      )}
    </div>
  );
}
