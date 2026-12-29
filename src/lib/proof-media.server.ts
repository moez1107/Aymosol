import { decryptSecret, encryptSecret } from "./backup-crypto.server.ts";
import { getSecuritySecret } from "./admin-security-crypto.server.ts";
import {
  DEFAULT_PROOF_MEDIA_CONFIG,
  sanitizeMediaUrl,
  type ProofMediaConfig,
} from "./proof-media-helpers.ts";
import {
  getSupabaseServerConfigIssue,
  isSupabaseServerReady,
} from "../integrations/supabase/server-env.ts";

const PROOF_VAULT_KEY = "PROOF_MEDIA_CONFIG_JSON";
export const PROOF_STORAGE_BUCKET = "aymo-proof-media";

let memConfig: ProofMediaConfig | null = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getAdminDb(): Promise<any | null> {
  if (!isSupabaseServerReady() || getSupabaseServerConfigIssue()) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
  return supabaseAdmin;
}

export function normalizeProofMediaConfig(input: Partial<ProofMediaConfig> | null | undefined): ProofMediaConfig {
  const base = DEFAULT_PROOF_MEDIA_CONFIG;
  if (!input || typeof input !== "object") return base;

  const fi = input.founderIntro ?? base.founderIntro;
  return {
    updatedAt: typeof input.updatedAt === "string" ? input.updatedAt : new Date().toISOString(),
    googleBusinessProfileUrl: sanitizeMediaUrl(input.googleBusinessProfileUrl),
    googleReviewsEmbedUrl: sanitizeMediaUrl(input.googleReviewsEmbedUrl),
    googleReviewsNote: typeof input.googleReviewsNote === "string" ? input.googleReviewsNote.trim().slice(0, 240) : "",
    founderIntro: {
      enabled: Boolean(fi.enabled),
      title: (fi.title ?? base.founderIntro.title).trim().slice(0, 160),
      speakerName: (fi.speakerName ?? base.founderIntro.speakerName).trim().slice(0, 80),
      speakerRole: (fi.speakerRole ?? base.founderIntro.speakerRole).trim().slice(0, 100),
      durationLabel: (fi.durationLabel ?? base.founderIntro.durationLabel).trim().slice(0, 40),
      summary: (fi.summary ?? base.founderIntro.summary).trim().slice(0, 420),
      videoUrl: sanitizeMediaUrl(fi.videoUrl),
      posterUrl: sanitizeMediaUrl(fi.posterUrl),
      ctaLabel: (fi.ctaLabel ?? base.founderIntro.ctaLabel).trim().slice(0, 60),
      ctaHref: sanitizeMediaUrl(fi.ctaHref) || "/contact?mode=booking",
    },
    clientVideos: Array.isArray(input.clientVideos)
      ? input.clientVideos.slice(0, 24).map((v) => ({
          id: String(v.id || ""),
          enabled: Boolean(v.enabled),
          clientName: String(v.clientName || "").trim().slice(0, 80),
          companyName: String(v.companyName || "").trim().slice(0, 100),
          location: String(v.location || "").trim().slice(0, 80),
          serviceTag: String(v.serviceTag || "").trim().slice(0, 60),
          quote: String(v.quote || "").trim().slice(0, 360),
          metricBadge: String(v.metricBadge || "").trim().slice(0, 60),
          videoUrl: sanitizeMediaUrl(v.videoUrl),
          posterUrl: sanitizeMediaUrl(v.posterUrl),
          createdAt: String(v.createdAt || new Date().toISOString()),
        }))
      : [],
    beforeAfterProofs: Array.isArray(input.beforeAfterProofs)
      ? input.beforeAfterProofs.slice(0, 24).map((p) => ({
          id: String(p.id || ""),
          enabled: Boolean(p.enabled),
          title: String(p.title || "").trim().slice(0, 140),
          clientIndustry: String(p.clientIndustry || "").trim().slice(0, 80),
          serviceTag: String(p.serviceTag || "").trim().slice(0, 60),
          liveUrl: sanitizeMediaUrl(p.liveUrl),
          beforeLabel: String(p.beforeLabel || "Before").trim().slice(0, 40),
          beforeValue: String(p.beforeValue || "").trim().slice(0, 60),
          afterLabel: String(p.afterLabel || "After").trim().slice(0, 40),
          afterValue: String(p.afterValue || "").trim().slice(0, 60),
          beforeImageUrl: sanitizeMediaUrl(p.beforeImageUrl),
          afterImageUrl: sanitizeMediaUrl(p.afterImageUrl),
          summary: String(p.summary || "").trim().slice(0, 420),
          createdAt: String(p.createdAt || new Date().toISOString()),
        }))
      : [],
  };
}

export async function loadProofMediaConfig(): Promise<ProofMediaConfig> {
  const db = await getAdminDb();
  if (!db) {
    return memConfig ?? DEFAULT_PROOF_MEDIA_CONFIG;
  }
  try {
    const { data, error } = await db
      .from("integration_credentials")
      .select("secret_enc, enabled")
      .eq("key", PROOF_VAULT_KEY)
      .maybeSingle();
    if (error || !data?.enabled || !data.secret_enc) {
      return memConfig ?? DEFAULT_PROOF_MEDIA_CONFIG;
    }
    const raw = decryptSecret(String(data.secret_enc), getSecuritySecret()).toString("utf8");
    const parsed = JSON.parse(raw) as Partial<ProofMediaConfig>;
    return normalizeProofMediaConfig(parsed);
  } catch {
    return memConfig ?? DEFAULT_PROOF_MEDIA_CONFIG;
  }
}

export async function saveProofMediaConfig(
  config: ProofMediaConfig,
  userId: string,
): Promise<{ ok: boolean; config: ProofMediaConfig; error?: string }> {
  const stamped = normalizeProofMediaConfig({
    ...config,
    updatedAt: new Date().toISOString(),
  });
  memConfig = stamped;

  const db = await getAdminDb();
  if (!db) return { ok: true, config: stamped };

  try {
    const secretEnc = encryptSecret(JSON.stringify(stamped), getSecuritySecret());
    const { error } = await db.from("integration_credentials").upsert({
      key: PROOF_VAULT_KEY,
      category: "automation",
      label: "Proof Media, Founder Video & Client Testimonials",
      secret_enc: secretEnc,
      masked_hint: `${stamped.clientVideos.filter((v) => v.enabled).length} videos · ${stamped.beforeAfterProofs.filter((p) => p.enabled).length} proofs`,
      is_secret: true,
      enabled: true,
      updated_by: userId,
      updated_at: stamped.updatedAt,
    });
    if (error) return { ok: false, config: stamped, error: error.message };
    return { ok: true, config: stamped };
  } catch (err) {
    return {
      ok: false,
      config: stamped,
      error: err instanceof Error ? err.message : "Failed to save proof media configuration.",
    };
  }
}

export async function uploadProofMediaToStorage(input: {
  fileName: string;
  mimeType: string;
  bytes: Buffer;
}): Promise<{ ok: true; url: string; storage: "supabase" | "local" } | { ok: false; error: string }> {
  const db = await getAdminDb();
  if (db) {
    try {
      // Ensure bucket exists (idempotent)
      const { data: buckets } = await db.storage.listBuckets();
      const exists = Array.isArray(buckets) && buckets.some((b: { name?: string }) => b.name === PROOF_STORAGE_BUCKET);
      if (!exists) {
        await db.storage.createBucket(PROOF_STORAGE_BUCKET, {
          public: true,
          fileSizeLimit: 52428800,
        });
      }
      const { error: uploadErr } = await db.storage
        .from(PROOF_STORAGE_BUCKET)
        .upload(input.fileName, input.bytes, {
          contentType: input.mimeType || "application/octet-stream",
          upsert: false,
          cacheControl: "31536000",
        });
      if (!uploadErr) {
        const { data: pub } = db.storage.from(PROOF_STORAGE_BUCKET).getPublicUrl(input.fileName);
        if (pub?.publicUrl) {
          return { ok: true, url: pub.publicUrl, storage: "supabase" };
        }
      }
    } catch {
      // Fall through to local upload fallback below
    }
  }

  // Local fallback for dev / self-hosted environments without Supabase Storage bucket
  try {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const dir = path.resolve(process.cwd(), "uploads", "proof");
    await fs.mkdir(dir, { recursive: true });
    await fs.writeFile(path.join(dir, input.fileName), input.bytes);
    return {
      ok: true,
      url: `/api/public/proof-file/${encodeURIComponent(input.fileName)}`,
      storage: "local",
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? `Upload failed (${err.message}). Configure Supabase Storage or paste a YouTube/Vimeo/HTTPS URL.`
          : "Upload failed. Please paste a YouTube/Vimeo/HTTPS URL instead.",
    };
  }
}
