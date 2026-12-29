import { useEffect, useState, type ReactNode } from "react";

interface DeferredClientMountProps {
  children: ReactNode;
  delayMs?: number;
}

/**
 * Defers hydration/mounting of non-critical overlays and secondary scripts until after
 * initial paint & idle window (or first user interaction) to keep mobile TBT under 200 ms.
 */
export function DeferredClientMount({ children, delayMs = 2400 }: DeferredClientMountProps) {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    let activated = false;
    let timeoutId: number | undefined;
    let idleId: number | undefined;

    const activate = () => {
      if (activated) return;
      activated = true;
      cleanup();
      setReady(true);
    };

    const onInteract = () => activate();
    const events: (keyof WindowEventMap)[] = ["pointerdown", "keydown", "scroll", "touchstart"];

    const scheduleIdle = () => {
      const w = window as Window & {
        requestIdleCallback?: (cb: () => void, opts?: { timeout?: number }) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (typeof w.requestIdleCallback === "function") {
        idleId = w.requestIdleCallback(activate, { timeout: delayMs });
      } else {
        timeoutId = window.setTimeout(activate, delayMs);
      }
    };

    const onLoad = () => {
      timeoutId = window.setTimeout(scheduleIdle, Math.min(delayMs, 1200));
    };

    const cleanup = () => {
      events.forEach((ev) => window.removeEventListener(ev, onInteract));
      window.removeEventListener("load", onLoad);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      const w = window as Window & { cancelIdleCallback?: (id: number) => void };
      if (idleId !== undefined && typeof w.cancelIdleCallback === "function") {
        w.cancelIdleCallback(idleId);
      }
    };

    events.forEach((ev) => window.addEventListener(ev, onInteract, { once: true, passive: true }));

    if (document.readyState === "complete") {
      onLoad();
    } else {
      window.addEventListener("load", onLoad, { once: true });
      // Safety ceiling in case load is delayed by a slow external asset
      timeoutId = window.setTimeout(activate, delayMs + 1500);
    }

    return cleanup;
  }, [delayMs]);

  if (!ready) return null;
  return <>{children}</>;
}
