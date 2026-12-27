import { decryptSecret, encryptSecret } from "./backup-crypto.server.ts";
import { getSecuritySecret } from "./admin-security-crypto.server.ts";
import {
  DEFAULT_RESTAURANT_LANDING_CONFIG,
  type LandingPageConfig,
} from "./landing-page-helpers.ts";
import {
  getSupabaseServerConfigIssue,
  isSupabaseServerReady,
} from "../integrations/supabase/server-env.ts";

const LANDING_VAULT_KEY = "LANDING_PAGE_RESTAURANTS_JSON";

let memConfig: LandingPageConfig | null = null;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getAdminDb(): Promise<any | null> {
  if (!isSupabaseServerReady() || getSupabaseServerConfigIssue()) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
  return supabaseAdmin;
}

export async function loadRestaurantLandingConfig(): Promise<LandingPageConfig> {
  const db = await getAdminDb();
  if (!db) {
    return memConfig ?? DEFAULT_RESTAURANT_LANDING_CONFIG;
  }
  try {
    const { data, error } = await db
      .from("integration_credentials")
      .select("secret_enc, enabled")
      .eq("key", LANDING_VAULT_KEY)
      .maybeSingle();
    if (error || !data?.enabled || !data.secret_enc) {
      return memConfig ?? DEFAULT_RESTAURANT_LANDING_CONFIG;
    }
    const raw = decryptSecret(String(data.secret_enc), getSecuritySecret()).toString("utf8");
    const parsed = JSON.parse(raw) as LandingPageConfig;
    if (!parsed || !parsed.global || !Array.isArray(parsed.sections)) {
      return DEFAULT_RESTAURANT_LANDING_CONFIG;
    }
    return parsed;
  } catch {
    return memConfig ?? DEFAULT_RESTAURANT_LANDING_CONFIG;
  }
}

export async function saveRestaurantLandingConfig(
  config: LandingPageConfig,
  userId: string,
): Promise<{ ok: boolean; config: LandingPageConfig; error?: string }> {
  const stamped: LandingPageConfig = {
    ...config,
    slug: "restaurants",
    updatedAt: new Date().toISOString(),
  };
  memConfig = stamped;

  const db = await getAdminDb();
  if (!db) return { ok: true, config: stamped };

  try {
    const secretEnc = encryptSecret(JSON.stringify(stamped), getSecuritySecret());
    const { error } = await db.from("integration_credentials").upsert({
      key: LANDING_VAULT_KEY,
      category: "automation",
      label: "Restaurant 5-in-1 Ad Landing Page Builder",
      secret_enc: secretEnc,
      masked_hint: `${stamped.sections.filter((s) => s.visible).length} live sections`,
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
      error: err instanceof Error ? err.message : "Failed to save landing page config.",
    };
  }
}

export async function resetRestaurantLandingConfig(userId: string) {
  return saveRestaurantLandingConfig(
    {
      ...DEFAULT_RESTAURANT_LANDING_CONFIG,
      updatedAt: new Date().toISOString(),
    },
    userId,
  );
}
