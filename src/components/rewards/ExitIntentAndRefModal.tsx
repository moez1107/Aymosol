import { Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  ArrowRight,
  CheckCircle2,
  Gift,
  Loader2,
  Sparkles,
  Tag,
  X,
} from "lucide-react";
import { useMemberRewards } from "@/lib/use-member-rewards";
import { normalizePromoCode } from "@/lib/rewards-helpers";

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

const EXIT_STORAGE_KEY = "aymo_exit_popup_at";
const REF_MODAL_SESSION_KEY = "aymo_ref_modal_seen";

interface RefModalData {
  valid: boolean;
  code: string;
  referrerFirstName: string;
  discountPct: number;
}

export function ExitIntentAndRefModal() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const { user, authReady, publicConfig, storedRefCode, saveRefCode } = useMemberRewards();

  const isHidden = HIDDEN_PREFIXES.some(
    (p) => pathname === p || pathname.startsWith(`${p}/`),
  );

  // Referral Welcome Modal state
  const [refModal, setRefModal] = useState<RefModalData | null>(null);
  const [refModalOpen, setRefModalOpen] = useState(false);

  // Exit-Intent Popup state
  const [exitOpen, setExitOpen] = useState(false);
  const [exitEmail, setExitEmail] = useState("");
  const [exitName, setExitName] = useState("");
  const [exitWebsite, setExitWebsite] = useState(""); // honeypot
  const [exitSubmitting, setExitSubmitting] = useState(false);
  const [exitDoneMsg, setExitDoneMsg] = useState<string | null>(null);

  // 1. Referral Welcome Modal: opens once per session when signed-out visitor arrives with ?ref=CODE
  useEffect(() => {
    if (isHidden || !authReady || user) return;
    if (!publicConfig?.referralModal?.enabled) return;
    if (typeof window === "undefined") return;

    const params = new URLSearchParams(window.location.search);
    const urlRef = normalizePromoCode(params.get("ref"));
    const code = urlRef || storedRefCode;
    if (!code) return;

    const seenKey = `${REF_MODAL_SESSION_KEY}:${code}`;
    try {
      if (window.sessionStorage.getItem(seenKey) === "1") return;
    } catch {
      // ignore storage errors
    }

    let active = true;
    fetch(`/api/rewards/public?ref=${encodeURIComponent(code)}`)
      .then((r) => r.json())
      .then(
        (json: {
          ok?: boolean;
          referral?: {
            valid?: boolean;
            code?: string;
            referrerFirstName?: string;
            discountPct?: number;
          };
        }) => {
          if (!active || !json.ok || !json.referral?.valid || !json.referral.code) return;
          saveRefCode(json.referral.code);
          setRefModal({
            valid: true,
            code: json.referral.code,
            referrerFirstName: json.referral.referrerFirstName || "Your Friend",
            discountPct: json.referral.discountPct ?? publicConfig.defaultReferralDiscountPct,
          });
          setRefModalOpen(true);
          try {
            window.sessionStorage.setItem(seenKey, "1");
          } catch {
            // ignore
          }
        },
      )
      .catch(() => {});

    return () => {
      active = false;
    };
  }, [isHidden, authReady, user, publicConfig, storedRefCode, saveRefCode]);

  // 2. Exit-Intent Popup: desktop mouse leave near top edge after delay, respects cooldown
  useEffect(() => {
    if (isHidden || !authReady || user || refModalOpen) return;
    const cfg = publicConfig?.exitIntent;
    if (!cfg?.enabled) return;
    if (typeof window === "undefined") return;

    const cooldownMs = Math.max(1, cfg.cooldownHours || 24) * 3_600_000;
    try {
      const lastShown = Number(window.localStorage.getItem(EXIT_STORAGE_KEY) || "0");
      if (lastShown > 0 && Date.now() - lastShown < cooldownMs) return;
    } catch {
      // ignore
    }

    let armed = false;
    let triggered = false;
    const armTimer = window.setTimeout(
      () => {
        armed = true;
      },
      Math.max(0, (cfg.triggerDelaySec ?? 8) * 1000),
    );

    const trigger = () => {
      if (!armed || triggered) return;
      triggered = true;
      setExitOpen(true);
      try {
        window.localStorage.setItem(EXIT_STORAGE_KEY, String(Date.now()));
      } catch {
        // ignore
      }
    };

    const handleMouseOut = (e: MouseEvent) => {
      if (e.clientY <= 12 && !e.relatedTarget) {
        trigger();
      }
    };

    document.addEventListener("mouseout", handleMouseOut);
    return () => {
      window.clearTimeout(armTimer);
      document.removeEventListener("mouseout", handleMouseOut);
    };
  }, [isHidden, authReady, user, refModalOpen, publicConfig]);

  async function handleExitSubmit(e: FormEvent) {
    e.preventDefault();
    if (!exitEmail.trim()) return;
    setExitSubmitting(true);
    try {
      const resp = await fetch("/api/rewards/public", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "exit_intent_claim",
          email: exitEmail.trim(),
          name: exitName.trim() || undefined,
          sourcePath: pathname,
          website: exitWebsite,
        }),
      });
      const json = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        message?: string;
        error?: string;
      };
      if (!resp.ok || !json.ok) {
        toast.error(json.error || "Please enter a valid email address.");
        return;
      }
      setExitDoneMsg(
        json.message || "Check your inbox — and sign in to spin the wheel for an instant discount!",
      );
      toast.success("Welcome offer claimed!");
    } catch {
      toast.error("Could not submit right now. Please try again.");
    } finally {
      setExitSubmitting(false);
    }
  }

  if (isHidden) return null;

  return (
    <>
      {/* Referral Welcome Modal */}
      {refModalOpen && refModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e1b4b]/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Referral invitation"
        >
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/60 bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setRefModalOpen(false)}
              aria-label="Close referral modal"
              className="absolute right-3.5 top-3.5 z-10 grid size-8 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
            >
              <X className="size-4" />
            </button>

            <div className="bg-gradient-to-br from-[#1e1b4b] via-[#312e81] to-[#7C3AED] px-6 pb-6 pt-8 text-center text-white">
              <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-white/15 backdrop-blur-sm">
                <Gift className="size-7 text-amber-300" />
              </div>
              <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.16em] text-violet-200">
                VIP Invite from {refModal.referrerFirstName}
              </p>
              <h2 className="mt-1.5 font-display text-2xl font-extrabold leading-tight">
                {publicConfig?.referralModal.headline || "You've Been Invited!"}
              </h2>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-4 py-1.5 text-sm font-extrabold text-amber-200">
                <Tag className="size-4" />
                <span className="tabular-nums">{refModal.discountPct}% OFF</span> + Free Spin
              </div>
            </div>

            <div className="space-y-4 p-6 text-center">
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {publicConfig?.referralModal.subtext}
              </p>

              <div className="rounded-2xl border border-primary/20 bg-violet-50/70 px-4 py-2.5">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                  Referral Code Auto-Applied
                </span>
                <p className="font-mono text-base font-black tracking-wider text-primary">
                  {refModal.code}
                </p>
              </div>

              <div className="flex flex-col gap-2">
                <Link
                  to="/login"
                  search={{ ref: refModal.code } as Record<string, string>}
                  onClick={() => setRefModalOpen(false)}
                  className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-espresso text-sm font-extrabold text-white shadow-md transition hover:bg-cocoa"
                >
                  Claim {refModal.discountPct}% OFF &amp; Sign Up <ArrowRight className="size-4" />
                </Link>
                <button
                  type="button"
                  onClick={() => setRefModalOpen(false)}
                  className="h-9 text-xs font-bold text-muted-foreground hover:text-espresso"
                >
                  Continue browsing first
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Exit-Intent Save Popup */}
      {exitOpen && !refModalOpen && publicConfig?.exitIntent && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1e1b4b]/55 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Special welcome offer"
        >
          <div className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/60 bg-white shadow-2xl">
            <button
              type="button"
              onClick={() => setExitOpen(false)}
              aria-label="Close offer popup"
              className="absolute right-3.5 top-3.5 z-10 grid size-8 place-items-center rounded-full bg-white/15 text-white transition hover:bg-white/25"
            >
              <X className="size-4" />
            </button>

            <div className="bg-gradient-to-br from-[#1e1b4b] to-[#6d28d9] px-6 pb-5 pt-7 text-white">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em] text-amber-300">
                <Sparkles className="size-3.5" />
                {publicConfig.exitIntent.offerBadge}
              </div>
              <h2 className="mt-2 font-display text-2xl font-extrabold leading-tight">
                {publicConfig.exitIntent.headline}
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-violet-100/90 sm:text-sm">
                {publicConfig.exitIntent.subtext}
              </p>
            </div>

            <div className="p-6">
              {exitDoneMsg ? (
                <div className="space-y-4 text-center">
                  <div className="mx-auto grid size-12 place-items-center rounded-full bg-emerald-100 text-emerald-600">
                    <CheckCircle2 className="size-6" />
                  </div>
                  <p className="text-sm font-bold text-espresso">{exitDoneMsg}</p>
                  <Link
                    to="/login"
                    onClick={() => setExitOpen(false)}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-primary text-sm font-extrabold text-white transition hover:bg-primary/90"
                  >
                    Open Spin Wheel &amp; Rewards <ArrowRight className="size-4" />
                  </Link>
                </div>
              ) : (
                <form onSubmit={handleExitSubmit} className="space-y-3">
                  {/* Honeypot field */}
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={exitWebsite}
                    onChange={(e) => setExitWebsite(e.target.value)}
                    className="hidden"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={exitName}
                    onChange={(e) => setExitName(e.target.value)}
                    placeholder="Your Name (optional)"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-primary"
                  />
                  <input
                    type="email"
                    required
                    value={exitEmail}
                    onChange={(e) => setExitEmail(e.target.value)}
                    placeholder="Enter your business email"
                    className="h-11 w-full rounded-xl border border-border bg-background px-3.5 text-sm outline-none focus:border-primary"
                  />
                  <button
                    type="submit"
                    disabled={exitSubmitting}
                    className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-full bg-espresso text-sm font-extrabold text-white shadow-md transition hover:bg-cocoa disabled:opacity-60"
                  >
                    {exitSubmitting ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : (
                      <>
                        {publicConfig.exitIntent.ctaLabel} <ArrowRight className="size-4" />
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setExitOpen(false)}
                    className="h-8 w-full text-xs font-semibold text-muted-foreground hover:text-espresso"
                  >
                    No thanks, I&apos;ll pay full price
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
