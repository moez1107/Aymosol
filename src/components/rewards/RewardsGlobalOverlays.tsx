import { Link, useRouterState } from "@tanstack/react-router";
import { ArrowRight, Gift, Tag, X } from "lucide-react";
import { useState } from "react";
import { useMemberRewards } from "@/lib/use-member-rewards";

const HIDDEN_PREFIXES = [
  "/admin",
  "/staff",
  "/clients",
  "/portal",
  "/landing-page",
  "/login",
  "/auth",
  "/dev-auth",
  "/gd-auth",
  "/pm-auth",
  "/seo-auth",
  "/smm-auth",
];

/**
 * 1. Non-blocking referral promo bar when a visitor arrives with ?ref=CODE and is not yet signed in.
 * 2. Floating Spin-the-Wheel / Rewards shortcut when Admin keeps the wheel ON.
 */
export function RewardsGlobalOverlays() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, storedRefCode, publicConfig, activeDiscountPct } = useMemberRewards();
  const [dismissedRefBar, setDismissedRefBar] = useState(false);

  const isHidden = HIDDEN_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );
  if (isHidden) return null;

  const showRefInvite =
    !user && Boolean(storedRefCode) && !dismissedRefBar;
  const showActivePerkBar =
    !showRefInvite &&
    Boolean(user) &&
    activeDiscountPct > 0 &&
    pathname !== "/rewards" &&
    !pathname.startsWith("/services/");
  const isCleanHeroPage = pathname === "/";
  const showFloatingWheel =
    Boolean(publicConfig?.enabled && publicConfig?.showFloatingButton) &&
    pathname !== "/rewards" &&
    !showRefInvite &&
    !showActivePerkBar &&
    !isCleanHeroPage;

  return (
    <>
      {showRefInvite && (
        <div className="fixed inset-x-3 bottom-20 z-40 mx-auto max-w-xl rounded-2xl border border-primary/25 bg-white/95 p-3.5 shadow-[0_20px_50px_-15px_rgba(30,27,75,0.28)] backdrop-blur-xl sm:bottom-5">
          <div className="flex items-center gap-3">
            <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <Tag className="size-5" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-extrabold text-espresso">
                Referral Code <span className="font-mono text-primary">{storedRefCode}</span> Ready!
              </div>
              <div className="text-[11px] text-muted-foreground">
                Sign in or create an account to unlock {publicConfig?.defaultReferralDiscountPct ?? 10}% OFF + Spin the Wheel.
              </div>
            </div>
            <Link
              to="/login"
              search={{ ref: storedRefCode } as Record<string, string>}
              className="inline-flex h-9 shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-espresso px-3.5 text-xs font-bold text-white transition hover:bg-cocoa"
            >
              Claim <ArrowRight className="size-3.5" />
            </Link>
            <button
              type="button"
              onClick={() => setDismissedRefBar(true)}
              aria-label="Dismiss referral notice"
              className="grid size-7 shrink-0 place-items-center rounded-full text-muted-foreground hover:bg-muted"
            >
              <X className="size-3.5" />
            </button>
          </div>
        </div>
      )}

      {showActivePerkBar && (
        <Link
          to="/rewards"
          className="fixed bottom-20 left-3 z-40 inline-flex h-10 items-center gap-2 rounded-full border border-emerald-200 bg-white/95 px-4 text-xs font-extrabold text-espresso shadow-lg backdrop-blur-xl transition hover:-translate-y-0.5 sm:bottom-5 sm:left-5"
        >
          <Tag className="size-3.5 text-emerald-600" />
          <span>{activeDiscountPct}% OFF Active</span>
        </Link>
      )}

      {showFloatingWheel && (
        <Link
          to="/rewards"
          aria-label="Open Spin the Wheel and Member Rewards"
          className="fixed bottom-20 right-4 z-40 inline-flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-[#1e1b4b] to-[#7C3AED] px-4 text-xs font-extrabold text-white shadow-[0_14px_32px_-8px_rgba(124,58,237,0.65)] transition hover:scale-105 sm:bottom-[76px] sm:right-5"
        >
          <Gift className="size-4" />
          <span className="hidden sm:inline">Spin &amp; Win</span>
        </Link>
      )}
    </>
  );
}
