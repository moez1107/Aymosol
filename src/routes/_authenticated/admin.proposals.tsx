import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Copy, ExternalLink, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { CrudTable } from "@/components/admin/CrudTable";
import { adminAuthedFetch } from "@/lib/admin-auth-fetch";

export const Route = createFileRoute("/_authenticated/admin/proposals")({
  component: AdminProposalsPage,
});

function AdminProposalsPage() {
  const [busyId, setBusyId] = useState<string | null>(null);

  async function handleShare(proposalId: string, sendEmail: boolean) {
    setBusyId(`${proposalId}:${sendEmail ? "send" : "copy"}`);
    try {
      const resp = await adminAuthedFetch("/api/proposals/share", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ proposalId, sendEmail }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        shareUrl?: string;
        emailSent?: boolean;
        emailError?: string | null;
        error?: string;
      };
      if (!resp.ok || !data.ok || !data.shareUrl) {
        toast.error(data.error || "Could not prepare proposal link.");
        return;
      }
      if (sendEmail) {
        if (data.emailSent) {
          toast.success("Proposal link emailed to client!");
        } else {
          await navigator.clipboard.writeText(data.shareUrl).catch(() => {});
          toast.error(
            data.emailError
              ? `Link copied, but email failed: ${data.emailError}`
              : "Email not configured yet — share link copied instead.",
          );
        }
      } else {
        await navigator.clipboard.writeText(data.shareUrl);
        toast.success("Shareable proposal link copied!");
      }
    } finally {
      setBusyId(null);
    }
  }

  return (
    <CrudTable
      table="proposals"
      title="Proposals"
      orderBy={{ column: "created_at", ascending: false }}
      defaults={{ status: "draft", currency: "USD", subtotal: 0, discount: 0, total: 0 }}
      fields={[
        { section: "Proposal", name: "title", label: "Title", type: "text", required: true },
        { name: "client_name", label: "Client name", type: "text", required: true },
        { name: "client_email", label: "Client email", type: "text" },
        { name: "currency", label: "Currency", type: "select", options: ["USD", "PKR", "EUR", "GBP", "AED"] },
        {
          name: "items",
          label: "Line items",
          type: "repeater",
          itemLabel: "Item",
          subFields: [
            { name: "name", label: "Item", type: "text" },
            { name: "detail", label: "Detail", type: "text" },
            { name: "qty", label: "Qty", type: "number" },
            { name: "price", label: "Price", type: "number" },
          ],
        },
        { name: "subtotal", label: "Subtotal", type: "number" },
        { name: "discount", label: "Discount", type: "number" },
        { name: "total", label: "Total", type: "number" },
        { name: "notes", label: "Notes / terms", type: "textarea" },
        {
          name: "status",
          label: "Status",
          type: "select",
          options: ["draft", "sent", "viewed", "accepted", "declined"],
        },
        { name: "valid_until", label: "Valid until (YYYY-MM-DD)", type: "text" },
      ]}
      listColumns={[
        {
          key: "created_at",
          label: "Created",
          render: (r) => new Date(String(r["created_at"])).toLocaleDateString(),
        },
        { key: "title", label: "Title" },
        { key: "client_name", label: "Client" },
        {
          key: "total",
          label: "Total",
          render: (r) => `${r["currency"] || "USD"} ${Number(r["total"] ?? 0).toLocaleString()}`,
        },
        {
          key: "status",
          label: "Status",
          render: (r) => {
            const s = String(r["status"] || "draft");
            const cls =
              s === "accepted"
                ? "bg-emerald-100 text-emerald-700"
                : s === "declined"
                  ? "bg-red-100 text-red-700"
                  : s === "viewed"
                    ? "bg-indigo-100 text-indigo-700"
                    : "bg-amber-100 text-amber-700";
            return (
              <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${cls}`}>
                {s}
              </span>
            );
          },
        },
        {
          key: "share_actions",
          label: "Share / E-Sign",
          render: (r) => {
            const id = String(r["id"] || "");
            const tok = String(r["share_token"] || "");
            return (
              <div className="flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                <button
                  type="button"
                  onClick={() => void handleShare(id, false)}
                  disabled={busyId !== null}
                  className="inline-flex items-center gap-1 rounded-full border border-espresso/15 bg-white px-2.5 py-1 text-[11px] font-semibold text-espresso hover:bg-sand transition-colors"
                >
                  {busyId === `${id}:copy` ? <Loader2 className="h-3 w-3 animate-spin" /> : <Copy className="h-3 w-3" />}
                  Copy Link
                </button>
                <button
                  type="button"
                  onClick={() => void handleShare(id, true)}
                  disabled={busyId !== null}
                  className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-primary hover:text-white transition-colors"
                >
                  {busyId === `${id}:send` ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                  Send
                </button>
                {tok && (
                  <a
                    href={`/proposal/${encodeURIComponent(tok)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-espresso/15 bg-white px-2.5 py-1 text-[11px] font-semibold text-espresso hover:bg-sand transition-colors"
                  >
                    <ExternalLink className="h-3 w-3" /> Open
                  </a>
                )}
              </div>
            );
          },
        },
      ]}
    />
  );
}
