import { useCallback, useEffect, useState } from "react";
import { Bell, BellOff, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/legacy-client";
import {
  urlBase64ToUint8Array,
  type PushPortalRole,
} from "@/lib/push-helpers";

interface PushNotificationToggleProps {
  role: PushPortalRole;
  className?: string;
}

type PushSupportState = "checking" | "unsupported" | "denied" | "enabled" | "disabled";

function isBrowserPushSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    "Notification" in window &&
    "serviceWorker" in navigator &&
    "PushManager" in window
  );
}

async function getAccessToken(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
}

export function PushNotificationToggle({
  role,
  className = "",
}: PushNotificationToggleProps) {
  const [state, setState] = useState<PushSupportState>("checking");
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);

  const syncStatus = useCallback(async () => {
    if (!isBrowserPushSupported()) {
      setState("unsupported");
      return;
    }
    if (Notification.permission === "denied") {
      setState("denied");
      return;
    }
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      setState(sub ? "enabled" : "disabled");
    } catch {
      setState("disabled");
    }
  }, []);

  useEffect(() => {
    void syncStatus();
  }, [syncStatus]);

  async function enablePush() {
    if (!isBrowserPushSupported()) {
      toast.error("Install this app on your phone/browser to enable lock-screen alerts.");
      return;
    }
    setBusy(true);
    try {
      const token = await getAccessToken();
      if (!token) {
        toast.error("Please sign in again to enable push notifications.");
        return;
      }

      const permission = await Notification.requestPermission();
      if (permission !== "granted") {
        setState(permission === "denied" ? "denied" : "disabled");
        toast.error(
          permission === "denied"
            ? "Notifications are blocked. Enable them in browser/device settings."
            : "Notification permission was dismissed.",
        );
        return;
      }

      const keyResp = await fetch("/api/push/public-key");
      const keyData = (await keyResp.json().catch(() => ({}))) as {
        ok?: boolean;
        publicKey?: string;
        error?: string;
      };
      if (!keyResp.ok || !keyData.ok || !keyData.publicKey) {
        toast.error(keyData.error || "Push service is not configured on the server yet.");
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      let subscription = await registration.pushManager.getSubscription();
      if (!subscription) {
        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(keyData.publicKey) as BufferSource,
        });
      }

      const saveResp = await fetch("/api/push/subscribe", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          role,
          subscription: subscription.toJSON(),
        }),
      });
      const saveData = (await saveResp.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!saveResp.ok || !saveData.ok) {
        toast.error(saveData.error || "Could not save push subscription.");
        return;
      }

      setState("enabled");
      toast.success("Lock-screen alerts enabled on this device!");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not enable push alerts.");
    } finally {
      setBusy(false);
    }
  }

  async function disablePush() {
    setBusy(true);
    try {
      const token = await getAccessToken();
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = reg ? await reg.pushManager.getSubscription() : null;
      if (sub) {
        const endpoint = sub.endpoint;
        await sub.unsubscribe().catch(() => {});
        if (token) {
          await fetch("/api/push/subscribe", {
            method: "DELETE",
            headers: {
              "content-type": "application/json",
              authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ endpoint }),
          }).catch(() => {});
        }
      }
      setState("disabled");
      toast.success("Push alerts turned off for this device.");
    } finally {
      setBusy(false);
    }
  }

  async function sendTestPush() {
    setTesting(true);
    try {
      const token = await getAccessToken();
      if (!token) {
        toast.error("Please sign in again.");
        return;
      }
      const resp = await fetch("/api/push/test", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ role }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        sent?: number;
        error?: string;
      };
      if (!resp.ok || !data.ok) {
        toast.error(data.error || "Could not send test notification.");
        return;
      }
      if ((data.sent ?? 0) === 0) {
        toast.error("No active device subscription found. Turn alerts off and on again.");
        return;
      }
      toast.success("Test notification sent! Check your lock screen.");
    } finally {
      setTesting(false);
    }
  }

  if (state === "unsupported" || state === "checking") {
    return null;
  }

  const labelByRole: Record<PushPortalRole, string> = {
    admin: "Admin Push Alerts",
    staff: "Team Push Alerts",
    client: "Live Push Alerts",
  };

  if (state === "enabled") {
    return (
      <div className={`flex items-center gap-1.5 ${className}`}>
        <button
          type="button"
          onClick={() => void disablePush()}
          disabled={busy}
          title="Disable lock-screen push notifications"
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-500/20 disabled:opacity-60 transition-colors"
        >
          {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bell className="h-3.5 w-3.5" />}
          <span className="truncate">Alerts On</span>
        </button>
        <button
          type="button"
          onClick={() => void sendTestPush()}
          disabled={testing}
          title="Send test notification"
          className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-border bg-background/80 text-foreground/75 hover:bg-muted disabled:opacity-60 transition-colors"
        >
          {testing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
        </button>
      </div>
    );
  }

  if (state === "denied") {
    return (
      <div
        className={`flex items-center gap-2 rounded-xl border border-amber-300/60 bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-800 ${className}`}
      >
        <BellOff className="h-3.5 w-3.5 shrink-0" />
        <span className="truncate">Notifications blocked</span>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => void enablePush()}
      disabled={busy}
      className={`inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-background/80 px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-60 transition-colors ${className}`}
    >
      {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Bell className="h-3.5 w-3.5" />}
      <span className="truncate">{labelByRole[role]}</span>
    </button>
  );
}
