import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Gift,
  Loader2,
  LogIn,
  Sparkles,
  Tag,
  UserPlus,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/legacy-client";
import { lovable } from "@/integrations/lovable";
import { useMemberRewards } from "@/lib/use-member-rewards";
import { normalizePromoCode } from "@/lib/rewards-helpers";
import { SiteFooter, SiteHeader } from "@/components/site";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Sign In or Create Account — AYMO Digital Rewards & Referrals" },
      {
        name: "description",
        content:
          "Sign in or sign up with a referral code to unlock exclusive service discounts, spin-the-wheel prizes, and your personal partner link.",
      },
    ],
  }),
  component: PublicLoginPage,
});

interface RefLookupState {
  checked: boolean;
  valid: boolean;
  code?: string;
  referrerFirstName?: string;
  discountPct: number;
  rewardPct: number;
}

function PublicLoginPage() {
  const navigate = useNavigate();
  const { user, storedRefCode, saveRefCode, refreshDashboard, publicConfig } =
    useMemberRewards();

  const [mode, setMode] = useState<"signup" | "signin">("signup");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [refInput, setRefInput] = useState("");
  const [nextPath, setNextPath] = useState("/rewards");
  const [refInfo, setRefInfo] = useState<RefLookupState | null>(null);
  const [checkingRef, setCheckingRef] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pull ?ref=CODE and ?next=/services/... from URL on mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const urlRef = normalizePromoCode(params.get("ref"));
    const urlNext = params.get("next");
    if (urlNext && urlNext.startsWith("/") && !urlNext.startsWith("//")) {
      setNextPath(urlNext);
    }
    const modeParam = params.get("mode");
    if (modeParam === "signin") setMode("signin");
    if (urlRef) {
      setRefInput(urlRef);
      setMode("signup");
      saveRefCode(urlRef);
    } else if (storedRefCode) {
      setRefInput(storedRefCode);
    }
  }, [storedRefCode, saveRefCode]);

  // Live validate referral code against server
  useEffect(() => {
    const clean = normalizePromoCode(refInput);
    if (!clean) {
      setRefInfo(null);
      return;
    }
    let active = true;
    const timer = setTimeout(() => {
      setCheckingRef(true);
      fetch(`/api/rewards/public?ref=${encodeURIComponent(clean)}`)
        .then((r) => r.json())
        .then((json: { ok?: boolean; referral?: Omit<RefLookupState, "checked"> }) => {
          if (!active) return;
          if (json.ok && json.referral) {
            setRefInfo({ checked: true, ...json.referral });
            if (json.referral.valid && json.referral.code) {
              saveRefCode(json.referral.code);
            }
          } else {
            setRefInfo(null);
          }
        })
        .catch(() => {})
        .finally(() => {
          if (active) setCheckingRef(false);
        });
    }, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [refInput, saveRefCode]);

  async function attachReferralAfterAuth(accessToken: string, displayName: string, codeToAttach: string) {
    try {
      const resp = await fetch("/api/rewards/member", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          action: "register_referral",
          name: displayName,
          referralCode: normalizePromoCode(codeToAttach) || undefined,
        }),
      });
      const json = (await resp.json().catch(() => ({}))) as {
        applied?: boolean;
        message?: string;
      };
      if (json.applied && json.message) {
        toast.success(json.message);
      }
    } catch {
      // non-fatal; account still created
    }
  }

  // If already logged in via OAuth callback or existing session, attach pending ref & redirect
  useEffect(() => {
    if (!user) return;
    let active = true;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const token = data.session?.access_token;
      if (token && storedRefCode) {
        await attachReferralAfterAuth(token, user.name, storedRefCode);
      }
      await refreshDashboard();
      if (active) {
        navigate({ to: nextPath as "/" });
      }
    })();
    return () => {
      active = false;
    };
  }, [user, storedRefCode, nextPath, navigate, refreshDashboard]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = name.trim() || cleanEmail.split("@")[0] || "Member";

      if (mode === "signup") {
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: { full_name: cleanName },
            emailRedirectTo: `${window.location.origin}/login?next=${encodeURIComponent(nextPath)}`,
          },
        });
        if (signUpErr) throw signUpErr;

        if (data.session?.access_token) {
          await attachReferralAfterAuth(data.session.access_token, cleanName, refInput);
          await refreshDashboard();
          toast.success("Account created! Your rewards hub is ready.");
          navigate({ to: nextPath as "/" });
        } else {
          if (refInput) saveRefCode(refInput);
          toast.success("Please check your email to confirm your account, then sign in.");
          setMode("signin");
        }
      } else {
        const { data, error: signInErr } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });
        if (signInErr) throw signInErr;
        if (data.session?.access_token) {
          await attachReferralAfterAuth(
            data.session.access_token,
            cleanName,
            refInput || storedRefCode,
          );
        }
        await refreshDashboard();
        toast.success("Welcome back!");
        navigate({ to: nextPath as "/" });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleLogin() {
    setError(null);
    if (refInput) saveRefCode(refInput);
    setBusy(true);
    try {
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: `${window.location.origin}/login?next=${encodeURIComponent(nextPath)}`,
      });
      if (result.error) throw result.error;
      if (!result.redirected) {
        await refreshDashboard();
        navigate({ to: nextPath as "/" });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google sign-in failed.");
    } finally {
      setBusy(false);
    }
  }

  const defaultDisc = publicConfig?.defaultReferralDiscountPct ?? 10;

  return (
    <main className="min-h-screen overflow-x-clip bg-transparent text-foreground">
      <SiteHeader />

      <section className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 lg:pt-14">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted-foreground transition hover:text-primary"
        >
          <ArrowLeft className="size-3.5" />
          Back to Home
        </Link>

        <div className="mt-6 grid items-stretch gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10">
          {/* Left Column: Referral Promotion & Perks Showcase */}
          <div className="flex flex-col justify-center rounded-3xl bg-[#1e1b4b] p-7 text-white shadow-2xl sm:p-10">
            <p className="text-xs font-bold tracking-wide text-violet-200">
              Member Rewards &amp; Referral Program
            </p>
            <h1 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
              {refInfo?.valid
                ? `${refInfo.referrerFirstName} invited you — unlock ${refInfo.discountPct}% OFF!`
                : publicConfig?.promoHeadline ||
                  `Sign up & unlock ${defaultDisc}% OFF + Spin-the-Wheel rewards`}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-indigo-100/90 sm:text-base">
              {publicConfig?.promoSubtext ||
                "Join free to claim your referral discount on any service, spin the wheel for bonus vouchers, and earn commission whenever friends order using your code."}
            </p>

            {/* Active Referral Highlight Box */}
            {refInfo?.valid && (
              <div className="mt-6 rounded-2xl border border-emerald-400/35 bg-emerald-500/15 p-4 backdrop-blur-sm">
                <div className="flex items-center gap-2 text-xs font-extrabold text-emerald-300">
                  <CheckCircle2 className="size-4 shrink-0" />
                  Referral Code Verified: {refInfo.code}
                </div>
                <p className="mt-1 text-xs leading-relaxed text-emerald-50/90">
                  Create your account or sign in right now — your{" "}
                  <strong>{refInfo.discountPct}% OFF discount</strong> will appear automatically on
                  every service page!
                </p>
              </div>
            )}

            <div className="mt-8 grid gap-4 border-t border-white/15 pt-7 sm:grid-cols-2">
              <div className="rounded-2xl bg-white/[0.08] p-4 backdrop-blur-sm">
                <Tag className="size-5 text-violet-300" />
                <div className="mt-2 font-display text-sm font-extrabold">
                  Instant {refInfo?.valid ? refInfo.discountPct : defaultDisc}% Discount
                </div>
                <p className="mt-1 text-xs text-indigo-200/85">
                  Shown automatically at the top of every service page after login.
                </p>
              </div>
              <div className="rounded-2xl bg-white/[0.08] p-4 backdrop-blur-sm">
                <Gift className="size-5 text-emerald-300" />
                <div className="mt-2 font-display text-sm font-extrabold">
                  Spin Wheel &amp; Scratch Card
                </div>
                <p className="mt-1 text-xs text-indigo-200/85">
                  Win extra vouchers up to 20% off, free SEO audits, or VIP calls.
                </p>
              </div>
            </div>
          </div>

          {/* Right Column: Clean Frosted Glass Login / Sign Up Form */}
          <div className="ios-glass-panel rounded-3xl p-6 sm:p-8">
            {/* Segmented Mode Switch */}
            <div className="grid grid-cols-2 gap-1 rounded-2xl bg-espresso/[0.06] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                }}
                className={`h-10 rounded-xl text-xs font-extrabold transition ${
                  mode === "signup"
                    ? "bg-white text-espresso shadow-sm"
                    : "text-espresso/70 hover:text-espresso"
                }`}
              >
                Create Account
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signin");
                  setError(null);
                }}
                className={`h-10 rounded-xl text-xs font-extrabold transition ${
                  mode === "signin"
                    ? "bg-white text-espresso shadow-sm"
                    : "text-espresso/70 hover:text-espresso"
                }`}
              >
                Sign In
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === "signup" && (
                <div>
                  <label className="mb-1.5 block text-xs font-bold text-espresso/80">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ali Raza"
                    className="h-11 w-full rounded-xl border border-input bg-white/90 px-3.5 text-sm text-espresso focus:border-primary focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-bold text-espresso/80">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="h-11 w-full rounded-xl border border-input bg-white/90 px-3.5 text-sm text-espresso focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-bold text-espresso/80">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="h-11 w-full rounded-xl border border-input bg-white/90 px-3.5 text-sm text-espresso focus:border-primary focus:outline-none"
                />
              </div>

              {/* Referral Code Input (auto-filled from ?ref=CODE) */}
              <div>
                <label className="mb-1.5 flex items-center justify-between text-xs font-bold text-espresso/80">
                  <span>Referral Code (Optional)</span>
                  {checkingRef && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                      <Loader2 className="size-3 animate-spin" /> Checking...
                    </span>
                  )}
                  {!checkingRef && refInfo?.valid && (
                    <span className="text-[11px] font-bold text-emerald-600">
                      Valid · {refInfo.discountPct}% OFF
                    </span>
                  )}
                  {!checkingRef && refInfo && !refInfo.valid && (
                    <span className="text-[11px] font-semibold text-rose-600">Code not found</span>
                  )}
                </label>
                <input
                  type="text"
                  value={refInput}
                  onChange={(e) => setRefInput(e.target.value.toUpperCase())}
                  placeholder="e.g. HAMZ-8F2K"
                  className="h-11 w-full rounded-xl border border-input bg-white/90 px-3.5 font-mono text-sm font-bold uppercase tracking-wider text-espresso focus:border-primary focus:outline-none"
                />
              </div>

              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-espresso px-6 text-sm font-extrabold text-white shadow-lg transition hover:bg-cocoa disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : mode === "signup" ? (
                  <UserPlus className="size-4" />
                ) : (
                  <LogIn className="size-4" />
                )}
                {mode === "signup"
                  ? refInfo?.valid
                    ? `Sign Up & Claim ${refInfo.discountPct}% OFF`
                    : "Create Free Account"
                  : "Sign In to Rewards"}
                <ArrowRight className="size-4" />
              </button>
            </form>

            <div className="my-5 flex items-center gap-3 text-[11px] font-bold text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              <span>or continue with</span>
              <span className="h-px flex-1 bg-border" />
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={busy}
              className="inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-full border border-espresso/15 bg-white px-4 text-sm font-bold text-espresso shadow-xs transition hover:bg-[#f8fafc] disabled:opacity-60"
            >
              <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24">
                <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
              </svg>
              Continue with Google
            </button>

            <div className="mt-5 flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Sparkles className="size-3.5 text-primary" />
              <span>Already a partner client?</span>
              <Link to="/clients" className="font-bold text-primary hover:underline">
                Client Portal
              </Link>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </main>
  );
}
