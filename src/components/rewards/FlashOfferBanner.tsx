import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowRight, Clock, Flame, X } from "lucide-react";
import { useMemberRewards } from "@/lib/use-member-rewards";
import { isFlashOfferActive } from "@/lib/rewards-helpers";

const HIDDEN_PREFIXES = [
  "/admin",
  "/staff",
  "/clients",
  "/portal",
  "/landing-page",
  "/auth",
  "/dev-auth",
  "/gd-auth",
  "/pm-auth",
  "/seo-auth",
  "/smm-auth",
];

function formatCountdown(remainingMs: number): string {
  const totalSec = Math.max(0, Math.floor(remainingMs / 1000));
  const days = Math.floor(totalSec / 86400);
  const hrs = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (days > 0) return `${days}d ${pad(hrs)}h ${pad(mins)}m ${pad(secs)}s`;
  return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
}

export function FlashOfferBanner() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { publicConfig } = useMemberRewards();
  const [dismissed, setDismissed] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const flash = publicConfig?.flashOffer;
  const isHidden = HIDDEN_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  useEffect(() => {
    if (!flash?.enabled) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [flash?.enabled]);

  if (isHidden || dismissed || !flash || !isFlashOfferActive(flash, nowMs)) {
    return null;
  }

  const remainingMs = Math.max(0, Date.parse(flash.endsAt) - nowMs);
  const ctaIsExternal = /^https?:\/\//i.test(flash.ctaUrl);

  return (
    <div
      className="relative z-40 w-full border-b border-violet-500/30 bg-gradient-to-r from-[#1e1b4b] via-[#4c1d95] to-[#7C3AED] px-4 py-2 text-white"
      role="region"
      aria-label="Limited-time flash offer"
    >
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pr-7 text-center text-xs sm:text-[13px]">
        <span className="inline-flex items-center gap-1 font-extrabold uppercase tracking-wider text-amber-300">
          <Flame className="size-3.5" />
          {flash.badge}
        </span>
        <span className="font-bold">{flash.headline}</span>
        {flash.couponCode && (
          <span className="rounded bg-white/15 px-2 py-0.5 font-mono text-[11px] font-black tracking-wider text-amber-200">
            {flash.couponCode}
          </span>
        )}
        <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums text-white">
          <Clock className="size-3 text-amber-300" />
          {formatCountdown(remainingMs)}
        </span>
        {ctaIsExternal ? (
          <a
            href={flash.ctaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-espresso transition hover:bg-violet-50"
          >
            {flash.ctaLabel} <ArrowRight className="size-3" />
          </a>
        ) : (
          <Link
            to={flash.ctaUrl}
            className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1 text-[11px] font-extrabold text-espresso transition hover:bg-violet-50"
          >
            {flash.ctaLabel} <ArrowRight className="size-3" />
          </Link>
        )}
      </div>

      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label="Dismiss flash offer banner"
        className="absolute right-2.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-white/75 hover:bg-white/15 hover:text-white"
      >
        <X className="size-3.5" />
      </button>
    </div>
  );
}
