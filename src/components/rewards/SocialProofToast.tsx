import { useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Gift, Package, Sparkles, UserPlus, X } from "lucide-react";
import { useMemberRewards } from "@/lib/use-member-rewards";
import type { SocialProofEvent } from "@/lib/rewards-helpers";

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

function relativeTimeLabel(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 1000));
  if (diffSec < 60) return "just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

/**
 * Displays subtle real-data activity toasts (first name only, zero fake records).
 * If there are 0 real records in the database, stays completely hidden.
 */
export function SocialProofToast() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { publicConfig, user } = useMemberRewards();
  const [events, setEvents] = useState<SocialProofEvent[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [visible, setVisible] = useState(false);
  const [muted, setMuted] = useState(false);

  const cfg = publicConfig?.socialProof;
  const isHidden =
    HIDDEN_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`)) ||
    (Boolean(user) && pathname === "/rewards");

  useEffect(() => {
    if (isHidden || !cfg?.enabled || muted) return;
    let active = true;
    fetch("/api/rewards/public?include=activity")
      .then((r) => r.json())
      .then((json: { ok?: boolean; events?: SocialProofEvent[] }) => {
        if (active && json.ok && Array.isArray(json.events)) {
          setEvents(json.events);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [isHidden, cfg?.enabled, muted]);

  useEffect(() => {
    if (isHidden || !cfg?.enabled || muted || events.length === 0) return;

    let shownCount = 0;
    const maxShows = Math.max(1, Math.min(20, cfg.maxPerSession || 3));
    const intervalMs = Math.max(8, cfg.intervalSec || 20) * 1000;
    let hideTimer: number | undefined;

    const showNext = () => {
      if (shownCount >= maxShows) return;
      // Restraint rule: never stack a toast while any modal/dialog is open
      if (document.querySelector('[role="dialog"]')) return;
      setActiveIdx(shownCount % events.length);
      setVisible(true);
      shownCount += 1;
      hideTimer = window.setTimeout(() => setVisible(false), 5500);
    };

    const initialTimer = window.setTimeout(showNext, 7000);
    const loopTimer = window.setInterval(showNext, intervalMs);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(loopTimer);
      if (hideTimer) window.clearTimeout(hideTimer);
    };
  }, [isHidden, cfg?.enabled, cfg?.intervalSec, cfg?.maxPerSession, muted, events]);

  if (isHidden || muted || !visible || events.length === 0) return null;
  const current = events[activeIdx];
  if (!current) return null;

  const Icon =
    current.kind === "order"
      ? Package
      : current.kind === "gift_box"
        ? Gift
        : current.kind === "referral_signup"
          ? UserPlus
          : Sparkles;

  return (
    <div
      className="fixed bottom-36 left-3 z-30 w-[calc(100vw-24px)] max-w-[310px] rounded-2xl border border-primary/20 bg-white/95 p-3 shadow-[0_18px_40px_-18px_rgba(30,27,75,0.32)] backdrop-blur-xl sm:bottom-20 sm:left-5"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-start gap-2.5">
        <div className="grid size-8 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-[#1e1b4b] to-[#7C3AED] text-white">
          <Icon className="size-4" />
        </div>
        <div className="min-w-0 flex-1 pr-4">
          <p className="text-[11px] leading-snug text-espresso">
            <span className="font-extrabold">{current.firstName}</span> {current.summary}
          </p>
          <p className="mt-0.5 text-[10px] font-semibold text-muted-foreground">
            {relativeTimeLabel(current.createdAt)} · Verified activity
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setVisible(false);
            setMuted(true);
          }}
          aria-label="Hide activity notifications"
          className="absolute right-2 top-2 grid size-5 place-items-center rounded-full text-muted-foreground hover:bg-muted"
        >
          <X className="size-3" />
        </button>
      </div>
    </div>
  );
}
