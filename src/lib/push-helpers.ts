export type PushPortalRole = "admin" | "staff" | "client";

export interface PushSubscriptionKeys {
  p256dh: string;
  auth: string;
}

export interface BrowserPushSubscription {
  endpoint: string;
  expirationTime?: number | null;
  keys: PushSubscriptionKeys;
}

export interface StoredPushSubscription {
  id: string;
  endpoint: string;
  keys: PushSubscriptionKeys;
  role: PushPortalRole;
  userId: string;
  email: string;
  label: string;
  createdAt: string;
  lastUsedAt?: string;
}

export type PushEventKind =
  | "new_lead"
  | "booking"
  | "roi_report"
  | "chat_message"
  | "proposal_signed"
  | "proposal_declined"
  | "invoice_paid"
  | "bank_proof_submitted"
  | "bank_proof_verified"
  | "project_started"
  | "test";

export interface PushPayload {
  title: string;
  body: string;
  url: string;
  tag: string;
  kind: PushEventKind;
  requireInteraction?: boolean;
  timestamp?: number;
}

export const MAX_PUSH_SUBSCRIPTIONS = 250;

export function isValidPushEndpoint(endpoint: unknown): endpoint is string {
  if (typeof endpoint !== "string") return false;
  const trimmed = endpoint.trim();
  if (trimmed.length < 16 || trimmed.length > 2048) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") return false;
    return Boolean(parsed.hostname && parsed.hostname.includes("."));
  } catch {
    return false;
  }
}

export function isValidPushSubscription(
  input: unknown,
): input is BrowserPushSubscription {
  if (!input || typeof input !== "object") return false;
  const obj = input as Record<string, unknown>;
  if (!isValidPushEndpoint(obj["endpoint"])) return false;
  const keys = obj["keys"];
  if (!keys || typeof keys !== "object") return false;
  const keysObj = keys as Record<string, unknown>;
  const p256dh = typeof keysObj["p256dh"] === "string" ? keysObj["p256dh"].trim() : "";
  const auth = typeof keysObj["auth"] === "string" ? keysObj["auth"].trim() : "";
  if (p256dh.length < 20 || p256dh.length > 256) return false;
  if (auth.length < 8 || auth.length > 128) return false;
  return true;
}

export function normalizePushSubscriptionInput(
  input: unknown,
): BrowserPushSubscription | null {
  if (!isValidPushSubscription(input)) return null;
  return {
    endpoint: input.endpoint.trim(),
    expirationTime:
      typeof input.expirationTime === "number" ? input.expirationTime : null,
    keys: {
      p256dh: input.keys.p256dh.trim(),
      auth: input.keys.auth.trim(),
    },
  };
}

export function sanitizePushText(value: unknown, maxLen: number): string {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, maxLen);
}

export function sanitizePushUrl(value: unknown): string {
  if (typeof value !== "string") return "/";
  const trimmed = value.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed.slice(0, 300);
  }
  return "/";
}

export function buildPushPayload(params: {
  kind: PushEventKind;
  title: string;
  body: string;
  url: string;
  tag?: string;
  requireInteraction?: boolean;
}): PushPayload {
  const safeTitle = sanitizePushText(params.title, 80) || "Aymo Digital";
  const safeBody = sanitizePushText(params.body, 220) || "You have a new update.";
  const safeUrl = sanitizePushUrl(params.url);
  const safeTag =
    sanitizePushText(params.tag || `aymo-${params.kind}`, 64)
      .toLowerCase()
      .replace(/[^a-z0-9-_]/g, "-") || "aymo-alert";

  return {
    title: safeTitle,
    body: safeBody,
    url: safeUrl,
    tag: safeTag,
    kind: params.kind,
    requireInteraction: Boolean(params.requireInteraction),
    timestamp: Date.now(),
  };
}

export function upsertStoredSubscription(
  existing: StoredPushSubscription[],
  next: StoredPushSubscription,
  maxItems = MAX_PUSH_SUBSCRIPTIONS,
): StoredPushSubscription[] {
  const filtered = existing.filter((item) => item.endpoint !== next.endpoint);
  const merged = [next, ...filtered];
  return merged.slice(0, Math.max(1, maxItems));
}

export function removeStoredSubscriptionByEndpoint(
  existing: StoredPushSubscription[],
  endpoint: string,
): StoredPushSubscription[] {
  const target = endpoint.trim();
  return existing.filter((item) => item.endpoint !== target);
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData =
    typeof atob === "function"
      ? atob(base64)
      : Buffer.from(base64, "base64").toString("binary");
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function parseStoredSubscriptionsJson(
  raw: string | null | undefined,
): StoredPushSubscription[] {
  if (!raw || typeof raw !== "string") return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const valid: StoredPushSubscription[] = [];
    for (const item of parsed) {
      if (!item || typeof item !== "object") continue;
      const obj = item as Record<string, unknown>;
      if (!isValidPushSubscription(obj)) continue;
      const role = obj["role"];
      if (role !== "admin" && role !== "staff" && role !== "client") continue;
      const userId = typeof obj["userId"] === "string" ? obj["userId"].trim() : "";
      if (!userId) continue;
      valid.push({
        id: typeof obj["id"] === "string" && obj["id"] ? obj["id"] : `${role}-${userId}`,
        endpoint: obj.endpoint.trim(),
        keys: {
          p256dh: obj.keys.p256dh.trim(),
          auth: obj.keys.auth.trim(),
        },
        role,
        userId,
        email: typeof obj["email"] === "string" ? obj["email"].trim().toLowerCase() : "",
        label: sanitizePushText(obj["label"] || "Device", 64),
        createdAt:
          typeof obj["createdAt"] === "string" && obj["createdAt"]
            ? obj["createdAt"]
            : new Date().toISOString(),
        ...(typeof obj["lastUsedAt"] === "string" && obj["lastUsedAt"]
          ? { lastUsedAt: obj["lastUsedAt"] }
          : {}),
      });
    }
    return valid.slice(0, MAX_PUSH_SUBSCRIPTIONS);
  } catch {
    return [];
  }
}

export function detectDeviceLabel(userAgent: string | null | undefined): string {
  const ua = (userAgent || "").toLowerCase();
  if (!ua) return "Browser";
  if (ua.includes("iphone")) return "iPhone PWA";
  if (ua.includes("ipad")) return "iPad PWA";
  if (ua.includes("android")) return "Android PWA";
  if (ua.includes("mac os") || ua.includes("macintosh")) return "Mac Browser";
  if (ua.includes("windows")) return "Windows Browser";
  if (ua.includes("linux")) return "Linux Browser";
  return "Browser";
}
