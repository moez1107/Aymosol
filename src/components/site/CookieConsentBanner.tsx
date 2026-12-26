import { useEffect, useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import {
  CONSENT_OPEN_EVENT,
  applyConsentToProviders,
  isConsentPathExcluded,
  readStoredConsent,
  saveStoredConsent,
} from "@/lib/consent-mode";

/**
 * UK/EU GDPR & Google Consent Mode v2 cookie banner.
 * Appears only on public marketing pages until the visitor chooses preferences,
 * or whenever reopened via the Cookie Preferences link.
 */
export function CookieConsentBanner() {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [visible, setVisible] = useState(false);
  const [customizing, setCustomizing] = useState(false);
  const [analytics, setAnalytics] = useState(true);
  const [marketing, setMarketing] = useState(true);

  useEffect(() => {
    const saved = readStoredConsent();
    if (saved) {
      setAnalytics(saved.analytics);
      setMarketing(saved.marketing);
      applyConsentToProviders(saved);
      setVisible(false);
    } else if (!isConsentPathExcluded(pathname)) {
      const timer = window.setTimeout(() => setVisible(true), 600);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, [pathname]);

  useEffect(() => {
    const onOpen = () => {
      const saved = readStoredConsent();
      setAnalytics(saved ? saved.analytics : true);
      setMarketing(saved ? saved.marketing : true);
      setCustomizing(true);
      setVisible(true);
    };
    window.addEventListener(CONSENT_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, onOpen);
  }, []);

  if (!visible || isConsentPathExcluded(pathname)) return null;

  const choose = (nextAnalytics: boolean, nextMarketing: boolean) => {
    saveStoredConsent({ analytics: nextAnalytics, marketing: nextMarketing });
    setVisible(false);
    setCustomizing(false);
  };

  return (
    <div
      role="dialog"
      aria-live="polite"
      aria-label="Cookie consent preferences"
      className="fixed inset-x-3 bottom-20 z-[190] mx-auto max-w-3xl rounded-2xl border border-espresso/15 bg-card/95 p-4 shadow-2xl backdrop-blur-xl sm:bottom-5 sm:p-5"
    >
      <div className="flex items-start gap-3">
        <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-espresso/8 text-espresso">
          <ShieldCheck className="size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <h2 className="font-display text-sm font-bold text-espresso sm:text-base">
              Your Privacy &amp; Cookie Choices
            </h2>
            {customizing && (
              <button
                type="button"
                onClick={() => setVisible(false)}
                aria-label="Close cookie preferences"
                className="grid size-7 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            We use essential cookies for site security and optional analytics/advertising cookies (Consent Mode v2) to measure performance. Read our{" "}
            <Link to="/cookie-policy" className="font-semibold text-espresso underline underline-offset-2">
              Cookie Policy
            </Link>{" "}
            &amp;{" "}
            <Link to="/privacy" className="font-semibold text-espresso underline underline-offset-2">
              Privacy Policy
            </Link>
            .
          </p>

          {customizing && (
            <div className="mt-3 grid gap-2 rounded-xl border border-border bg-background/80 p-3 sm:grid-cols-3">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-foreground">Essential</span>
                <span className="text-[11px] font-medium text-muted-foreground">Always ON</span>
              </div>
              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-foreground">Analytics</span>
                <input
                  type="checkbox"
                  checked={analytics}
                  onChange={(e) => setAnalytics(e.target.checked)}
                  className="size-4 accent-espresso"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-foreground">Advertising</span>
                <input
                  type="checkbox"
                  checked={marketing}
                  onChange={(e) => setMarketing(e.target.checked)}
                  className="size-4 accent-espresso"
                />
              </label>
            </div>
          )}

          <div className="mt-3.5 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => choose(true, true)}
              className="inline-flex h-9 items-center justify-center rounded-full bg-espresso px-4 text-xs font-bold text-white transition hover:bg-cocoa"
            >
              Accept All
            </button>
            <button
              type="button"
              onClick={() => choose(false, false)}
              className="inline-flex h-9 items-center justify-center rounded-full border border-espresso/20 bg-background px-4 text-xs font-bold text-espresso transition hover:bg-muted"
            >
              Reject Non-Essential
            </button>
            {customizing ? (
              <button
                type="button"
                onClick={() => choose(analytics, marketing)}
                className="inline-flex h-9 items-center justify-center rounded-full border border-primary/30 bg-primary/10 px-4 text-xs font-bold text-primary transition hover:bg-primary/20"
              >
                Save Preferences
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setCustomizing(true)}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3 text-xs font-semibold text-muted-foreground transition hover:text-espresso"
              >
                <SlidersHorizontal className="size-3.5" /> Customize
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
