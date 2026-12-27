import crypto from "node:crypto";
import { decryptSecret, encryptSecret } from "./backup-crypto.server.ts";
import { getSecuritySecret } from "./admin-security-crypto.server.ts";
import type { BriefKind, ShareableBriefRecord } from "./batch2-helpers.ts";
import {
  getSupabaseServerConfigIssue,
  isSupabaseServerReady,
} from "../integrations/supabase/server-env.ts";

const BRIEFS_VAULT_KEY = "PUBLIC_BRIEFS_JSON";
const MAX_STORED_BRIEFS = 150;

// In-memory fallback so local dev / unconfigured DB still lets briefs work cleanly inside session
const memoryBriefs = new Map<string, ShareableBriefRecord>();

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getAdminDb(): Promise<any | null> {
  if (!isSupabaseServerReady() || getSupabaseServerConfigIssue()) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
  return supabaseAdmin;
}

async function readBriefsList(): Promise<ShareableBriefRecord[]> {
  const db = await getAdminDb();
  if (!db) {
    return Array.from(memoryBriefs.values());
  }
  try {
    const { data, error } = await db
      .from("integration_credentials")
      .select("secret_enc, enabled")
      .eq("key", BRIEFS_VAULT_KEY)
      .maybeSingle();
    if (error || !data?.enabled || !data.secret_enc) {
      return Array.from(memoryBriefs.values());
    }
    const raw = decryptSecret(String(data.secret_enc), getSecuritySecret()).toString("utf8");
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as ShareableBriefRecord[]) : [];
  } catch {
    return Array.from(memoryBriefs.values());
  }
}

async function writeBriefsList(list: ShareableBriefRecord[]): Promise<boolean> {
  const capped = list.slice(0, MAX_STORED_BRIEFS);
  const db = await getAdminDb();
  if (!db) return true;
  try {
    const secretEnc = encryptSecret(JSON.stringify(capped), getSecuritySecret());
    const { error } = await db.from("integration_credentials").upsert({
      key: BRIEFS_VAULT_KEY,
      category: "automation",
      label: "Shareable Client Boardroom Briefs",
      secret_enc: secretEnc,
      masked_hint: `${capped.length} briefs stored`,
      is_secret: true,
      enabled: true,
      updated_at: new Date().toISOString(),
    });
    return !error;
  } catch {
    return false;
  }
}

export async function createShareableBrief(params: {
  kind: BriefKind;
  title: string;
  preparedFor: string;
  summary: string;
  payload: Record<string, unknown>;
}): Promise<ShareableBriefRecord> {
  const id = crypto.randomBytes(6).toString("base64url").replace(/[^a-zA-Z0-9]/g, "").slice(0, 10) ||
    crypto.randomBytes(5).toString("hex");

  const record: ShareableBriefRecord = {
    id,
    kind: params.kind,
    title: params.title.trim().slice(0, 140),
    preparedFor: (params.preparedFor || "Decision Maker").trim().slice(0, 100),
    createdAt: new Date().toISOString(),
    summary: params.summary.trim().slice(0, 400),
    payload: params.payload,
  };

  memoryBriefs.set(id, record);
  const existing = await readBriefsList();
  const next = [record, ...existing.filter((b) => b.id !== id)].slice(0, MAX_STORED_BRIEFS);
  await writeBriefsList(next);
  return record;
}

export async function getShareableBriefById(id: string): Promise<ShareableBriefRecord | null> {
  const cleanId = id.trim();
  if (!/^[a-zA-Z0-9_-]{4,24}$/.test(cleanId)) return null;
  const mem = memoryBriefs.get(cleanId);
  if (mem) return mem;
  const list = await readBriefsList();
  return list.find((b) => b.id === cleanId) ?? null;
}
