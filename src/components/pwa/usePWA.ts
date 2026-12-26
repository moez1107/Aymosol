import { useCallback, useEffect, useState } from "react";

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

export interface PWAState {
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isOnline: boolean;
  updateReady: boolean;
  install: () => Promise<boolean>;
  applyUpdate: () => void;
}

let deferredPromptGlobal: BeforeInstallPromptEvent | null = null;
const promptListeners = new Set<() => void>();

function notifyPromptListeners() {
  for (const fn of promptListeners) fn();
}

export function usePWA(): PWAState {
  const [hasPrompt, setHasPrompt] = useState(Boolean(deferredPromptGlobal));
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isOnline, setIsOnline] = useState(true);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));
    setIsOnline(window.navigator.onLine);

    const onSyncPrompt = () => setHasPrompt(Boolean(deferredPromptGlobal));
    promptListeners.add(onSyncPrompt);

    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      deferredPromptGlobal = e as BeforeInstallPromptEvent;
      notifyPromptListeners();
    };
    const onAppInstalled = () => {
      deferredPromptGlobal = null;
      setIsInstalled(true);
      notifyPromptListeners();
    };
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onAppInstalled);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    // Register service worker once safely
    let registration: ServiceWorkerRegistration | undefined;
    if ("serviceWorker" in window.navigator) {
      window.navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .then((reg) => {
          registration = reg;
          if (reg.waiting) setWaitingWorker(reg.waiting);
          reg.addEventListener("updatefound", () => {
            const installing = reg.installing;
            if (!installing) return;
            installing.addEventListener("statechange", () => {
              if (installing.state === "installed" && window.navigator.serviceWorker.controller) {
                setWaitingWorker(installing);
              }
            });
          });
        })
        .catch(() => {
          // Non-fatal in environments that restrict SW registration
        });
    }

    return () => {
      promptListeners.delete(onSyncPrompt);
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onAppInstalled);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      void registration;
    };
  }, []);

  const install = useCallback(async () => {
    const promptEvent = deferredPromptGlobal;
    if (!promptEvent) return false;
    try {
      const triggerInstallPrompt = promptEvent.prompt.bind(promptEvent);
      await triggerInstallPrompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === "accepted") {
        deferredPromptGlobal = null;
        setIsInstalled(true);
        notifyPromptListeners();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  }, []);

  const applyUpdate = useCallback(() => {
    if (!waitingWorker) {
      window.location.reload();
      return;
    }
    waitingWorker.postMessage({ type: "SKIP_WAITING" });
    window.navigator.serviceWorker.addEventListener(
      "controllerchange",
      () => {
        window.location.reload();
      },
      { once: true },
    );
  }, [waitingWorker]);

  return {
    isInstallable: hasPrompt && !isInstalled,
    isInstalled,
    isIOS: isIOS && !isInstalled,
    isOnline,
    updateReady: Boolean(waitingWorker),
    install,
    applyUpdate,
  };
}
