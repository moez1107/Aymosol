import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import {
  ArrowRight,
  CheckCircle2,
  Gift,
  Loader2,
  Percent,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { useMemberRewards } from "@/lib/use-member-rewards";
import {
  computeDiscountedAmount,
  type ServiceOrderRecord,
} from "@/lib/rewards-helpers";

interface ServiceReferralBannerProps {
  serviceSlug: string;
  serviceTitle: string;
}

const CURRENCIES = ["USD", "PKR", "GBP", "AED", "EUR"] as const;

export function ServiceReferralBanner({
  serviceSlug,
  serviceTitle,
}: ServiceReferralBannerProps) {
  const {
    user,
    publicConfig,
    dashboard,
    storedRefCode,
    activeDiscountPct,
    activeCouponCode,
    getAuthToken,
    refreshDashboard,
  } = useMemberRewards();

  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [phone, setPhone] = useState("");
  const [budget, setBudget] = useState("");
  const [currency, setCurrency] = useState<string>("USD");
  const [couponInput, setCouponInput] = useState("");
  const [notes, setNotes] = useState("");
  const [confirmedOrder, setConfirmedOrder] = useState<ServiceOrderRecord | null>(null);

  const promoDiscount = publicConfig?.defaultReferralDiscountPct ?? 10;
  const effectiveDiscount = user ? activeDiscountPct : 0;
  const hasRefOrDiscount = Boolean(user && effectiveDiscount > 0) || Boolean(storedRefCode);

  // Only show a prominent banner if user has an active discount, came from a referral link,
  // or if rewards program is enabled globally.
  if (!hasRefOrDiscount && !publicConfig?.enabled) {
    return null;
  }

  const parsedBudget = Number(budget);
  const safeBudget = Number.isFinite(parsedBudget) && parsedBudget > 0 ? parsedBudget : 0;
  const estimate = computeDiscountedAmount(safeBudget, effectiveDiscount);

  const nextPath = `/services/${serviceSlug}`;
  const loginHref = storedRefCode
    ? `/login?ref=${encodeURIComponent(storedRefCode)}&next=${encodeURIComponent(nextPath)}`
    : `/login?next=${encodeURIComponent(nextPath)}`;

  function openOrderModal() {
    setConfirmedOrder(null);
    setCouponInput(activeCouponCode || "");
    setModalOpen(true);
  }

  async function handleSubmitOrder(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        toast.error("Please sign in again to place your discounted order.");
        return;
      }

      const resp = await fetch("/api/rewards/member", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action: "order_service",
          name: user.name,
          phone: phone.trim() || undefined,
          serviceSlug,
          serviceTitle,
          originalAmount: safeBudget,
          currency,
          couponCode: couponInput.trim() || undefined,
          notes: notes.trim() || undefined,
        }),
      });

      const json = (await resp.json()) as {
        ok?: boolean;
        error?: string;
        order?: ServiceOrderRecord;
      };
      if (!resp.ok || !json.ok || !json.order) {
        toast.error(json.error || "Could not submit your service order.");
        return;
      }

      setConfirmedOrder(json.order);
      toast.success(
        json.order.discountPct > 0
          ? `Order placed with ${json.order.discountPct}% discount applied!`
          : "Service order request received!",
      );
      void refreshDashboard();
    } catch {
      toast.error("Network error while placing your order.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="page-shell pt-5">
        {user && effectiveDiscount > 0 ? (
          <div className="relative overflow-hidden rounded-2xl border border-primary/25 bg-gradient-to-r from-[#1e1b4b] via-[#312e81] to-[#6d28d9] px-5 py-4 text-white shadow-[0_18px_40px_-24px_rgba(124,58,237,0.75)] sm:px-6">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex items-start gap-3">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/15 backdrop-blur-sm">
                  <Sparkles className="size-5 text-amber-300" />
                </div>
                <div>
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-violet-200">
                    Active Member Discount Unlocked
                  </p>
                  <h2 className="mt-0.5 font-display text-base font-extrabold leading-snug sm:text-lg">
                    Save <span className="tabular-nums text-amber-300">{effectiveDiscount}% OFF</span>{" "}
                    on {serviceTitle}
                    {dashboard?.member.referredByCode
                      ? ` via code ${dashboard.member.referredByCode}`
                      : activeCouponCode
                        ? ` with ${activeCouponCode}`
                        : ""}
                  </h2>
                  <p className="mt-0.5 text-xs text-white/80">
                    {dashboard?.member.referredByName
                      ? `Referred by ${dashboard.member.referredByName}. Your discount is automatically verified at checkout.`
                      : "Your best available referral or spin-wheel reward will be applied automatically."}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={openOrderModal}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full bg-white px-5 text-xs font-extrabold text-espresso shadow-sm transition hover:bg-violet-50 sm:text-sm"
                >
                  Order with {effectiveDiscount}% OFF <ArrowRight className="size-4" />
                </button>
                <Link
                  to="/rewards"
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-4 text-xs font-bold text-white transition hover:bg-white/20"
                >
                  <Gift className="size-3.5" /> Rewards
                </Link>
              </div>
            </div>
          </div>
        ) : user ? (
          <div className="ios-glass-card flex flex-col gap-3 rounded-2xl border border-primary/15 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
                <Gift className="size-4" />
              </div>
              <p className="text-xs font-semibold text-espresso sm:text-sm">
                Welcome back, <span className="font-extrabold">{user.name}</span>. Spin the wheel or order directly from your member account.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link
                to="/rewards"
                className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary/90"
              >
                <Sparkles className="size-3.5" /> Unlock Discount
              </Link>
              <button
                type="button"
                onClick={openOrderModal}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-espresso/15 bg-white px-4 text-xs font-bold text-espresso transition hover:border-primary/40 hover:text-primary"
              >
                Order Service
              </button>
            </div>
          </div>
        ) : (
          <div className="ios-glass-card flex flex-col gap-3 rounded-2xl border border-primary/20 bg-white/80 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#1e1b4b] to-[#7C3AED] text-white">
                <Percent className="size-4" />
              </div>
              <div>
                <p className="text-xs font-extrabold text-espresso sm:text-sm">
                  {storedRefCode ? (
                    <>
                      Referral Code <span className="font-mono text-primary">{storedRefCode}</span> Ready — Sign in for{" "}
                      <span className="tabular-nums text-primary">{promoDiscount}% OFF</span>
                    </>
                  ) : (
                    <>
                      Claim up to <span className="tabular-nums text-primary">{promoDiscount}% OFF</span> + Free Spin-the-Wheel Reward
                    </>
                  )}
                </p>
                <p className="text-[11px] text-muted-foreground sm:text-xs">
                  {storedRefCode
                    ? "Sign up or log in to lock this discount on your order."
                    : "Create a free account to spin for instant savings and track referrals."}
                </p>
              </div>
            </div>
            <Link
              to={loginHref}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full bg-espresso px-4 text-xs font-bold text-white shadow-sm transition hover:bg-cocoa"
            >
              {storedRefCode ? "Claim Discount" : "Login / Claim"} <ArrowRight className="size-3.5" />
            </Link>
          </div>
        )}
      </div>

      {/* Discounted Order Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e1b4b]/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={`Order ${serviceTitle}`}
        >
          <div className="relative w-full max-w-lg overflow-hidden rounded-3xl border border-white/60 bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-border/70 bg-gradient-to-r from-[#1e1b4b] to-[#5b21b6] px-6 py-4 text-white">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-violet-200">
                  Member Service Order
                </p>
                <h3 className="mt-0.5 font-display text-lg font-extrabold leading-tight">
                  {serviceTitle}
                </h3>
              </div>
              <button
                type="button"
                aria-label="Close order modal"
                onClick={() => setModalOpen(false)}
                className="grid size-8 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
              >
                <X className="size-4" />
              </button>
            </div>

            {confirmedOrder ? (
              <div className="space-y-4 p-6">
                <div className="flex flex-col items-center text-center">
                  <div className="grid size-12 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                    <CheckCircle2 className="size-7" />
                  </div>
                  <h4 className="mt-3 font-display text-xl font-extrabold text-espresso">
                    Order Request Confirmed
                  </h4>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                    We emailed your receipt to <strong>{confirmedOrder.email}</strong>
                    {confirmedOrder.referralCodeUsed
                      ? " and notified your referrer so they can track their reward."
                      : "."}
                  </p>
                </div>

                <div className="space-y-2 rounded-2xl border border-primary/15 bg-violet-50/70 p-4 text-xs sm:text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Order ID</span>
                    <span className="font-mono font-bold text-espresso">{confirmedOrder.id}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Service</span>
                    <span className="font-bold text-espresso">{confirmedOrder.serviceTitle}</span>
                  </div>
                  {confirmedOrder.referralCodeUsed && (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Referral Code Used</span>
                      <span className="font-mono font-extrabold text-primary">
                        {confirmedOrder.referralCodeUsed}
                      </span>
                    </div>
                  )}
                  {confirmedOrder.couponCodeUsed && (
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Reward Coupon</span>
                      <span className="font-mono font-bold text-espresso">
                        {confirmedOrder.couponCodeUsed}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Discount Applied</span>
                    <span className="font-extrabold tabular-nums text-emerald-700">
                      {confirmedOrder.discountPct}% OFF
                    </span>
                  </div>
                  {confirmedOrder.originalAmount > 0 && (
                    <>
                      <div className="flex items-center justify-between border-t border-primary/10 pt-2">
                        <span className="text-muted-foreground">You Save</span>
                        <span className="font-extrabold tabular-nums text-emerald-700">
                          {confirmedOrder.currency} {confirmedOrder.discountAmount.toLocaleString()}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-espresso">Estimated Total</span>
                        <span className="font-display text-base font-extrabold tabular-nums text-espresso">
                          {confirmedOrder.currency} {confirmedOrder.finalAmount.toLocaleString()}
                        </span>
                      </div>
                    </>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-1">
                  <Link
                    to="/rewards"
                    onClick={() => setModalOpen(false)}
                    className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full bg-espresso px-4 text-xs font-bold text-white transition hover:bg-cocoa sm:text-sm"
                  >
                    View My Orders &amp; Rewards <ArrowRight className="size-4" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="inline-flex h-10 items-center justify-center rounded-full border border-border px-5 text-xs font-bold text-foreground transition hover:bg-muted"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitOrder} className="space-y-4 p-6">
                {effectiveDiscount > 0 && (
                  <div className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-900">
                    <span className="flex items-center gap-1.5 font-bold">
                      <Tag className="size-3.5 text-emerald-600" />
                      Best Reward Auto-Applied
                    </span>
                    <span className="font-extrabold tabular-nums text-emerald-700">
                      {effectiveDiscount}% OFF
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-bold text-espresso">Phone / WhatsApp</label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+92 300 0000000"
                      className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-bold text-espresso">Coupon Code (Optional)</label>
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="e.g. AYMO10-ABC"
                      className="mt-1 h-10 w-full rounded-xl border border-border bg-background px-3 font-mono text-sm uppercase outline-none focus:border-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-espresso">
                    Estimated Project Budget (Optional)
                  </label>
                  <div className="mt-1 flex gap-2">
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      aria-label="Currency"
                      className="h-10 rounded-xl border border-border bg-background px-2.5 text-xs font-bold text-espresso outline-none focus:border-primary"
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min="0"
                      step="any"
                      value={budget}
                      onChange={(e) => setBudget(e.target.value)}
                      placeholder="Enter quoted or target budget"
                      className="h-10 flex-1 rounded-xl border border-border bg-background px-3 text-sm tabular-nums outline-none focus:border-primary"
                    />
                  </div>
                </div>

                {safeBudget > 0 && effectiveDiscount > 0 && (
                  <div className="rounded-xl border border-primary/15 bg-violet-50/70 px-4 py-3 text-xs">
                    <div className="flex justify-between text-muted-foreground">
                      <span>Original Estimate</span>
                      <span className="tabular-nums line-through">
                        {currency} {estimate.original.toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-1 flex justify-between font-bold text-emerald-700">
                      <span>Instant Savings ({estimate.discountPct}%)</span>
                      <span className="tabular-nums">
                        - {currency} {estimate.discountAmount.toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-1.5 flex justify-between border-t border-primary/10 pt-1.5 font-display text-sm font-extrabold text-espresso">
                      <span>Discounted Estimate</span>
                      <span className="tabular-nums">
                        {currency} {estimate.finalAmount.toLocaleString()}
                      </span>
                    </div>
                  </div>
                )}

                <div>
                  <label className="text-xs font-bold text-espresso">Project Details / Goals</label>
                  <textarea
                    rows={3}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Share your timeline, goals, or website link..."
                    className="mt-1 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setModalOpen(false)}
                    className="inline-flex h-10 items-center justify-center rounded-full border border-border px-5 text-xs font-bold text-foreground transition hover:bg-muted"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#1e1b4b] to-[#7C3AED] px-6 text-xs font-extrabold text-white shadow-md transition hover:opacity-95 disabled:opacity-60 sm:text-sm"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="size-4 animate-spin" /> Confirming...
                      </>
                    ) : (
                      <>
                        Confirm Discounted Order <ArrowRight className="size-4" />
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
