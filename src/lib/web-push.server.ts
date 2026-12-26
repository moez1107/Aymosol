import crypto from "node:crypto";
import {
  generateVAPIDKeys,
  sendNotification,
  setVapidDetails,
} from "web-push";
import { decryptSecret, encryptSecret } from "./backup-crypto.server.ts";
import { getSecuritySecret } from "./admin-security-crypto.server.ts";
import {
  buildPushPayload,
  parseStoredSubscriptionsJson,
  removeStoredSubscriptionByEndpoint,
  upsertStoredSubscription,
  type BrowserPushSubscription,
  type PushEventKind,
  type PushPayload,
  type PushPortalRole,
  type StoredPushSubscription,
} from "./push-helpers.ts";
import {
  getSupabaseServerConfigIssue,
  isSupabaseServerReady,
} from "../integrations/supabase/server-env.ts";

const VAPID_KEYS_STORAGE_KEY = "VAPID_KEYS_JSON";
const SUBS_STORAGE_KEY = "PUSH_SUBSCRIPTIONS_JSON";
const DEFAULT_VAPID_SUBJECT = "mailto:aymo.digital2801@gmail.com";

export interface VapidKeyPair {
  publicKey: string;
  privateKey: string;
  subject: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getAdminDb(): Promise<any | null> {
  if (!isSupabaseServerReady() || getSupabaseServerConfigIssue()) {
    return null;
  }
  const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
  return supabaseAdmin;
}

async function readEncryptedVaultValue(key: string): Promise<string | null> {
  const db = await getAdminDb();
  if (!db) return null;
  try {
    const { data, error } = await db
      .from("integration_credentials")
      .select("secret_enc, enabled")
      .eq("key", key)
      .maybeSingle();
    if (error || !data?.enabled || !data.secret_enc) return null;
    return decryptSecret(String(data.secret_enc), getSecuritySecret()).toString("utf8").trim();
  } catch {
    return null;
  }
}

async function writeEncryptedVaultValue(params: {
  key: string;
  label: string;
  value: string;
  hint: string;
  isSecret: boolean;
  userId?: string | null;
}): Promise<boolean> {
  const db = await getAdminDb();
  if (!db) return false;
  try {
    const secretEnc = encryptSecret(params.value, getSecuritySecret());
    const { error } = await db.from("integration_credentials").upsert({
      key: params.key,
      category: "automation",
      label: params.label,
      secret_enc: secretEnc,
      masked_hint: params.hint,
      is_secret: params.isSecret,
      enabled: true,
      updated_by: params.userId ?? null,
      updated_at: new Date().toISOString(),
    });
    return !error;
  } catch {
    return false;
  }
}

let memoryVapidCache: VapidKeyPair | null = null;

export async function getOrCreateVapidKeys(): Promise<VapidKeyPair | null> {
  const envPublic = process.env["VAPID_PUBLIC_KEY"]?.trim();
  const envPrivate = process.env["VAPID_PRIVATE_KEY"]?.trim();
  const subject = process.env["VAPID_SUBJECT"]?.trim() || DEFAULT_VAPID_SUBJECT;

  if (envPublic && envPrivate) {
    return { publicKey: envPublic, privateKey: envPrivate, subject };
  }

  if (memoryVapidCache) {
    return memoryVapidCache;
  }

  const stored = await readEncryptedVaultValue(VAPID_KEYS_STORAGE_KEY);
  if (stored) {
    try {
      const parsed = JSON.parse(stored) as Partial<VapidKeyPair>;
      if (parsed.publicKey && parsed.privateKey) {
        memoryVapidCache = {
          publicKey: String(parsed.publicKey),
          privateKey: String(parsed.privateKey),
          subject: parsed.subject ? String(parsed.subject) : subject,
        };
        return memoryVapidCache;
      }
    } catch {
      // Regenerate below if corrupted
    }
  }

  const db = await getAdminDb();
  if (!db) return null;

  const generated = generateVAPIDKeys();
  const pair: VapidKeyPair = {
    publicKey: generated.publicKey,
    privateKey: generated.privateKey,
    subject,
  };

  const saved = await writeEncryptedVaultValue({
    key: VAPID_KEYS_STORAGE_KEY,
    label: "Web Push VAPID Keypair",
    value: JSON.stringify(pair),
    hint: `pub:${pair.publicKey.slice(0, 12)}…`,
    isSecret: true,
  });

  if (!saved) return null;
  memoryVapidCache = pair;
  return pair;
}

export async function loadPushSubscriptions(): Promise<StoredPushSubscription[]> {
  const raw = await readEncryptedVaultValue(SUBS_STORAGE_KEY);
  return parseStoredSubscriptionsJson(raw);
}

async function savePushSubscriptions(
  items: StoredPushSubscription[],
  updatedBy?: string | null,
): Promise<boolean> {
  return writeEncryptedVaultValue({
    key: SUBS_STORAGE_KEY,
    label: "Web Push Subscriptions",
    value: JSON.stringify(items),
    hint: `${items.length} active device${items.length === 1 ? "" : "s"}`,
    isSecret: true,
    userId: updatedBy ?? null,
  });
}

export async function registerPushSubscription(params: {
  subscription: BrowserPushSubscription;
  role: PushPortalRole;
  userId: string;
  email: string;
  label: string;
}): Promise<{ ok: boolean; count: number; error?: string }> {
  const vapid = await getOrCreateVapidKeys();
  if (!vapid) {
    return {
      ok: false,
      count: 0,
      error: "Push service storage is not configured on this server.",
    };
  }

  const current = await loadPushSubscriptions();
  const id = crypto
    .createHash("sha256")
    .update(params.subscription.endpoint)
    .digest("hex")
    .slice(0, 16);

  const entry: StoredPushSubscription = {
    id,
    endpoint: params.subscription.endpoint,
    keys: params.subscription.keys,
    role: params.role,
    userId: params.userId,
    email: params.email.toLowerCase(),
    label: params.label,
    createdAt: new Date().toISOString(),
  };

  const next = upsertStoredSubscription(current, entry);
  const ok = await savePushSubscriptions(next, params.userId);
  if (!ok) {
    return { ok: false, count: current.length, error: "Could not save push subscription." };
  }
  return { ok: true, count: next.length };
}

export async function unregisterPushSubscription(params: {
  endpoint: string;
  userId: string;
}): Promise<{ ok: boolean; removed: boolean }> {
  const current = await loadPushSubscriptions();
  const target = current.find((item) => item.endpoint === params.endpoint.trim());
  if (!target) {
    return { ok: true, removed: false };
  }
  if (target.userId !== params.userId) {
    return { ok: false, removed: false };
  }
  const next = removeStoredSubscriptionByEndpoint(current, params.endpoint);
  const ok = await savePushSubscriptions(next, params.userId);
  return { ok, removed: ok };
}

export async function getSubscriptionCountForUser(
  userId: string,
  role?: PushPortalRole,
): Promise<number> {
  const all = await loadPushSubscriptions();
  return all.filter(
    (s) => s.userId === userId && (role ? s.role === role : true),
  ).length;
}

export async function authorizePushBearer(
  request: Request,
): Promise<
  | { ok: true; userId: string; email: string }
  | { ok: false; status: number; error: string }
> {
  const authHeader = request.headers.get("authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return { ok: false, status: 401, error: "Authentication required." };
  }
  const token = authHeader.slice(7).trim();
  if (!token || token.split(".").length !== 3) {
    return { ok: false, status: 401, error: "Invalid authentication token." };
  }
  const db = await getAdminDb();
  if (!db) {
    return { ok: false, status: 503, error: "Database credentials not configured on server." };
  }
  try {
    const { data, error } = await db.auth.getUser(token);
    const user = data?.user;
    if (error || !user?.id || !user?.email) {
      return { ok: false, status: 401, error: "Session expired. Please sign in again." };
    }
    return { ok: true, userId: String(user.id), email: String(user.email).toLowerCase() };
  } catch {
    return { ok: false, status: 401, error: "Could not verify authentication token." };
  }
}

export async function resolveUserPushRole(params: {
  userId: string;
  email: string;
  requestedRole?: string | null;
}): Promise<{ role: PushPortalRole; clientId?: string | null; staffId?: string | null } | null> {
  const db = await getAdminDb();
  if (!db) return null;

  const email = params.email.trim().toLowerCase();
  const req = params.requestedRole?.trim().toLowerCase();

  const checkAdmin = async (): Promise<boolean> => {
    try {
      const { data } = await db
        .from("user_roles")
        .select("role")
        .eq("user_id", params.userId)
        .eq("role", "admin")
        .maybeSingle();
      return Boolean(data?.role === "admin");
    } catch {
      return false;
    }
  };

  const checkStaff = async (): Promise<string | null> => {
    try {
      const { data } = await db
        .from("staff_members")
        .select("id, active")
        .eq("email", email)
        .eq("active", true)
        .maybeSingle();
      return data?.id ? String(data.id) : null;
    } catch {
      return null;
    }
  };

  const checkClient = async (): Promise<string | null> => {
    try {
      const { data } = await db
        .from("portal_clients")
        .select("id, active")
        .eq("email", email)
        .eq("active", true)
        .maybeSingle();
      return data?.id ? String(data.id) : null;
    } catch {
      return null;
    }
  };

  // Honor requested role only if the authenticated user genuinely possesses it
  if (req === "admin" && (await checkAdmin())) {
    return { role: "admin" };
  }
  if (req === "staff") {
    const staffId = await checkStaff();
    if (staffId) return { role: "staff", staffId };
  }
  if (req === "client") {
    const clientId = await checkClient();
    if (clientId) return { role: "client", clientId };
  }

  // Fallback automatic priority resolution
  if (await checkAdmin()) return { role: "admin" };
  const staffId = await checkStaff();
  if (staffId) return { role: "staff", staffId };
  const clientId = await checkClient();
  if (clientId) return { role: "client", clientId };
  return null;
}

export async function dispatchPushNotifications(params: {
  targets: StoredPushSubscription[];
  payload: PushPayload;
}): Promise<{ sent: number; failed: number; pruned: number }> {
  if (params.targets.length === 0) {
    return { sent: 0, failed: 0, pruned: 0 };
  }
  const vapid = await getOrCreateVapidKeys();
  if (!vapid) {
    return { sent: 0, failed: params.targets.length, pruned: 0 };
  }

  setVapidDetails(vapid.subject, vapid.publicKey, vapid.privateKey);
  const bodyStr = JSON.stringify(params.payload);

  const expiredEndpoints = new Set<string>();
  let sent = 0;
  let failed = 0;

  await Promise.allSettled(
    params.targets.map(async (sub) => {
      try {
        await sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.keys.p256dh, auth: sub.keys.auth },
          },
          bodyStr,
          { TTL: 86_400, urgency: "high" },
        );
        sent += 1;
      } catch (err) {
        failed += 1;
        const statusCode =
          typeof err === "object" && err && "statusCode" in err
            ? Number((err as { statusCode?: number }).statusCode)
            : 0;
        if (statusCode === 404 || statusCode === 410) {
          expiredEndpoints.add(sub.endpoint);
        }
      }
    }),
  );

  if (expiredEndpoints.size > 0) {
    const all = await loadPushSubscriptions();
    const kept = all.filter((item) => !expiredEndpoints.has(item.endpoint));
    await savePushSubscriptions(kept);
  }

  return { sent, failed, pruned: expiredEndpoints.size };
}

export async function sendPushToRole(params: {
  roles: PushPortalRole[];
  email?: string | null;
  userId?: string | null;
  kind: PushEventKind;
  title: string;
  body: string;
  url: string;
  tag?: string;
  requireInteraction?: boolean;
}): Promise<{ sent: number; failed: number; pruned: number }> {
  try {
    const all = await loadPushSubscriptions();
    const roleSet = new Set(params.roles);
    const emailFilter = params.email?.trim().toLowerCase() || "";
    const userFilter = params.userId?.trim() || "";

    const targets = all.filter((sub) => {
      if (!roleSet.has(sub.role)) return false;
      if (userFilter && sub.userId !== userFilter) return false;
      if (emailFilter && sub.email !== emailFilter) return false;
      return true;
    });

    if (targets.length === 0) {
      return { sent: 0, failed: 0, pruned: 0 };
    }

    const payload = buildPushPayload({
      kind: params.kind,
      title: params.title,
      body: params.body,
      url: params.url,
      ...(params.tag ? { tag: params.tag } : {}),
      ...(params.requireInteraction !== undefined
        ? { requireInteraction: params.requireInteraction }
        : {}),
    });

    return await dispatchPushNotifications({ targets, payload });
  } catch {
    return { sent: 0, failed: 0, pruned: 0 };
  }
}
