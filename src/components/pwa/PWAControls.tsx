import { useState } from "react";
import { Download, RefreshCw, Share, Smartphone, WifiOff, X } from "lucide-react";
import { usePWA } from "./usePWA";

export interface PWAInstallButtonProps {
  variant?: "default" | "compact" | "sidebar" | "header";
  label?: string;
  className?: string;
}

/**
 * Reusable in-app PWA install prompt mounted across public header,
 * Admin Console, Client Portal, Staff Portal, Manager Portal, and Department Portals.
 * Automatically hides when running in installed standalone mode.
 */
export function PWAInstallButton({
  variant = "default",
  label = "Install App",
  className = "",
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWA();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;
  if (!isInstallable && !isIOS) return null;

  const baseStyles =
    variant === "sidebar"
      ? "inline-flex w-full items-center justify-center gap-2 rounded-lg border border-espresso/12 bg-white/75 px-3 py-2 text-xs font-semibold text-espresso transition hover:bg-espresso hover:text-white whitespace-nowrap"
      : variant === "compact"
        ? "inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 text-xs font-semibold text-foreground transition hover:bg-muted whitespace-nowrap"
        : variant === "header"
          ? "inline-flex h-9 items-center gap-1.5 rounded-full border border-espresso/15 bg-card/85 px-3 text-xs font-bold text-espresso transition hover:border-primary/40 hover:text-primary whitespace-nowrap"
          : "inline-flex h-10 items-center gap-2 rounded-full bg-espresso px-4 text-xs font-bold text-white shadow-sm transition hover:bg-cocoa whitespace-nowrap";

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`${baseStyles} ${className}`.trim()}
        aria-label={isIOS ? "Install AYMO app on iPhone or iPad" : "Install AYMO app"}
      >
        {isIOS ? <Smartphone className="size-3.5 shrink-0" /> : <Download className="size-3.5 shrink-0" />}
        <span>{isIOS && variant === "header" ? "App" : label}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ios-pwa-title"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="relative w-full max-w-sm rounded-2xl border border-border bg-card p-6 text-left shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              aria-label="Close install instructions"
              className="absolute right-4 top-4 grid size-8 place-items-center rounded-full border border-border text-muted-foreground hover:text-foreground"
            >
              <X className="size-4" />
            </button>
            <div className="flex items-center gap-3">
              <img
                src="/apple-touch-icon.png"
                alt="AYMO DIGITAL"
                width={44}
                height={44}
                className="size-11 rounded-xl border border-border object-cover"
              />
              <div>
                <h3 id="ios-pwa-title" className="font-display text-base font-bold text-foreground">
                  Install AYMO App
                </h3>
                <p className="text-xs text-muted-foreground">iPhone &amp; iPad (Safari)</p>
              </div>
            </div>
            <ol className="mt-4 space-y-2.5 text-sm text-foreground/85">
              <li className="flex items-start gap-2.5">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-espresso text-[11px] font-bold text-white">
                  1
                </span>
                <span>
                  Tap the <Share className="inline size-3.5 align-text-bottom text-primary" />{" "}
                  <strong>Share</strong> button in your Safari toolbar.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-espresso text-[11px] font-bold text-white">
                  2
                </span>
                <span>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-espresso text-[11px] font-bold text-white">
                  3
                </span>
                <span>
                  Tap <strong>Add</strong> for instant full-screen access to every portal.
                </span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 h-10 w-full rounded-xl bg-espresso text-xs font-bold text-white transition hover:bg-cocoa"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
}

/**
 * Global connectivity & Service Worker update indicator mounted once in __root.tsx.
 */
export function PWAGlobalHost() {
  const { isOnline, updateReady, applyUpdate } = usePWA();

  return (
    <>
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 left-4 z-[180] inline-flex items-center gap-2 rounded-full border border-amber-500/40 bg-amber-600 px-3.5 py-2 text-xs font-bold text-white shadow-lg md:bottom-5"
        >
          <WifiOff className="size-3.5 shrink-0" />
          <span>Offline mode — showing cached content</span>
        </div>
      )}
      {updateReady && (
        <div
          role="status"
          className="fixed bottom-20 right-4 z-[180] flex items-center gap-2.5 rounded-full border border-espresso/15 bg-espresso px-4 py-2 text-xs font-semibold text-white shadow-xl md:bottom-5"
        >
          <span>New version ready</span>
          <button
            type="button"
            onClick={applyUpdate}
            className="inline-flex items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11px] font-bold text-espresso transition hover:opacity-90"
          >
            <RefreshCw className="size-3" /> Update
          </button>
        </div>
      )}
    </>
  );
}
