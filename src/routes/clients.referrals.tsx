import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  Check,
  Copy,
  DollarSign,
  Gift,
  Loader2,
  MessageCircle,
  RefreshCw,
  Share2,
  Users,
} from "lucide-react";
import { PortalHeading, PortalShell, EmptyState } from "@/components/portal/PortalShell";
import { supabase } from "@/integrations/supabase/legacy-client";
import { formatMoney } from "@/lib/payments-helpers";

export const Route = createFileRoute("/clients/referrals")({
  head: () => ({
    meta: [
      { title: "Referrals & Rewards — AYMO DIGITAL Client Portal" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: () => (
    <PortalShell>
      {(client) => <ClientReferralsContent clientName={client.name} />}
    </PortalShell>
  ),
});

interface ReferralCommissionRow {
  id: string;
  code: string;
  invoiceId: string;
  invoiceNumber: string;
  referredClientName: string;
  paidAmount: number;
  currency: string;
  ratePct: number;
  commissionAmount: number;
  status: "pending" | "paid";
  createdAt: string;
  paidAt?: string;
}

interface ReferralProfilePayload {
  ok: boolean;
  error?: string;
  record: {
    code: string;
    clientName: string;
    clientEmail: string;
    ratePct: number;
    createdAt: string;
  };
  referralLink: string;
  commissions: ReferralCommissionRow[];
  stats: {
    referredLeads: number;
    pendingCommission: number;
    paidCommission: number;
    totalEarned: number;
  };
}

function ClientReferralsContent({ clientName }: { clientName: string }) {
  const [data, setData] = useState<ReferralProfilePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { data: sessionData } = await supabase.auth.getSession();
      const token = sessionData.session?.access_token;
      if (!token) {
        setError("Your session has expired. Please sign in again.");
        return;
      }
      const resp = await fetch(
        `/api/clients/referrals?name=${encodeURIComponent(clientName)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      const json = (await resp.json().catch(() => ({}))) as ReferralProfilePayload;
      if (!resp.ok || !json.ok) {
        setError(json.error || "Unable to load your referral dashboard.");
        return;
      }
      setData(json);
    } catch {
      setError("Network error while loading your referral dashboard.");
    } finally {
      setLoading(false);
    }
  }, [clientName]);

  useEffect(() => {
    void load();
  }, [load]);

  async function copyText(text: string, type: "link" | "code") {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "link") {
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2000);
        toast.success("Referral link copied!");
      } else {
        setCopiedCode(true);
        setTimeout(() => setCopiedCode(false), 2000);
        toast.success("Referral code copied!");
      }
    } catch {
      toast.error("Could not copy automatically. Please select and copy manually.");
    }
  }

  function shareOnWhatsApp() {
    if (!data) return;
    const msg = `I recommend working with AYMO DIGITAL for websites, SEO, and growth systems. Use my partner link to get priority onboarding: ${data.referralLink}`;
    const url = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="space-y-6">
      <PortalHeading
        title="Referrals & Partner Rewards"
        subtitle="Share your unique partner link and earn automatic commission whenever a referred invoice is paid."
        right={
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECEBE8] bg-white px-3.5 py-2 text-xs font-semibold text-[#24262B] hover:border-[#85BBD6] disabled:opacity-60"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
        }
      />

      {loading && !data ? (
        <div className="grid min-h-[320px] place-items-center rounded-2xl border border-[#ECEBE8] bg-white">
          <Loader2 className="h-6 w-6 animate-spin text-[#85BBD6]" />
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-700">
          <p className="font-semibold">Unable to load referrals</p>
          <p className="mt-1 text-xs">{error}</p>
        </div>
      ) : data ? (
        <>
          {/* Hero referral link card */}
          <section className="rounded-2xl border border-[#ECEBE8] bg-white p-6 shadow-xs">
            <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F3FA] px-2.5 py-1 text-[11px] font-semibold text-[#2D6E92]">
                  <Gift className="h-3.5 w-3.5" />
                  {data.record.ratePct}% Partner Commission
                </div>
                <h2 className="font-heading text-lg font-bold text-[#24262B]">
                  Your unique referral link
                </h2>
                <p className="max-w-xl text-xs text-[#85858D]">
                  When someone visits using your link and becomes a client, their invoices are
                  tracked automatically and your {data.record.ratePct}% reward appears in the
                  ledger below as soon as payment clears.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void copyText(data.record.code, "code")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] px-3.5 py-2 font-mono text-xs font-semibold text-[#24262B] hover:border-[#85BBD6]"
                >
                  {copiedCode ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5 text-[#85BBD6]" />}
                  {data.record.code}
                </button>
                <button
                  type="button"
                  onClick={shareOnWhatsApp}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#25D366] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1EB958]"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  Share on WhatsApp
                </button>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                readOnly
                value={data.referralLink}
                className="flex-1 rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] px-4 py-2.5 font-mono text-xs text-[#24262B] outline-none"
              />
              <button
                type="button"
                onClick={() => void copyText(data.referralLink, "link")}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#24262B] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#24262B]/90"
              >
                {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                {copiedLink ? "Copied" : "Copy Link"}
              </button>
            </div>
          </section>

          {/* KPI Summary Cards */}
          <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                label: "Referred Leads",
                value: String(data.stats.referredLeads),
                sub: "Tracked via your link",
                icon: Users,
              },
              {
                label: "Pending Rewards",
                value: formatMoney(data.stats.pendingCommission, "USD"),
                sub: "Awaiting payout release",
                icon: Share2,
              },
              {
                label: "Paid Out",
                value: formatMoney(data.stats.paidCommission, "USD"),
                sub: "Completed partner payouts",
                icon: Check,
              },
              {
                label: "Total Earned",
                value: formatMoney(data.stats.totalEarned, "USD"),
                sub: `At ${data.record.ratePct}% rate`,
                icon: DollarSign,
              },
            ].map((card) => (
              <div
                key={card.label}
                className="rounded-2xl border border-[#ECEBE8] bg-white p-5 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[#85858D]">{card.label}</span>
                  <div className="grid h-8 w-8 place-items-center rounded-xl bg-[#E5F3FA] text-[#85BBD6]">
                    <card.icon className="h-4 w-4" />
                  </div>
                </div>
                <p className="mt-3 font-heading text-2xl font-bold text-[#24262B]">
                  {card.value}
                </p>
                <p className="mt-1 text-[11px] text-[#85858D]">{card.sub}</p>
              </div>
            ))}
          </section>

          {/* Commission Ledger */}
          <section className="rounded-2xl border border-[#ECEBE8] bg-white p-6 shadow-xs">
            <div className="mb-4 flex items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-base font-bold text-[#24262B]">
                  Commission Ledger
                </h2>
                <p className="text-xs text-[#85858D]">
                  Rewards are logged automatically when referred client invoices are settled.
                </p>
              </div>
            </div>

            {data.commissions.length === 0 ? (
              <EmptyState
                icon={Gift}
                title="No commissions earned yet"
                description="Share your referral link with founders or teams who need websites, SEO, or growth engineering. Rewards appear here automatically once their invoice is paid."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#ECEBE8] text-[11px] font-semibold uppercase tracking-wide text-[#85858D]">
                      <th className="py-3 pr-4">Date</th>
                      <th className="py-3 pr-4">Referred Client</th>
                      <th className="py-3 pr-4">Invoice</th>
                      <th className="py-3 pr-4">Paid Amount</th>
                      <th className="py-3 pr-4">Your Reward</th>
                      <th className="py-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEBE8]">
                    {data.commissions.map((row) => (
                      <tr key={row.id} className="hover:bg-[#FAFAF8]">
                        <td className="py-3.5 pr-4 text-[#85858D]">
                          {new Date(row.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 pr-4 font-medium text-[#24262B]">
                          {row.referredClientName}
                        </td>
                        <td className="py-3.5 pr-4 font-mono text-[#85858D]">
                          #{row.invoiceNumber}
                        </td>
                        <td className="py-3.5 pr-4 text-[#24262B]">
                          {formatMoney(row.paidAmount, row.currency)}
                        </td>
                        <td className="py-3.5 pr-4 font-semibold text-[#24262B]">
                          {formatMoney(row.commissionAmount, row.currency)}{" "}
                          <span className="font-normal text-[#85858D]">({row.ratePct}%)</span>
                        </td>
                        <td className="py-3.5">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              row.status === "paid"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {row.status === "paid" ? "Paid Out" : "Pending"}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
