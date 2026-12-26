export const CONSENT_STORAGE_KEY = "aymo_consent_v2";
export const CONSENT_TTL_MS = 180 * 24 * 60 * 60 * 1000;
export const CONSENT_EVENT_NAME = "aymo:consent-updated";
export const CONSENT_OPEN_EVENT = "aymo:open-consent-banner";

export interface ConsentPreferences {
  necessary: true;
  analytics: boolean;
  marketing: boolean;
  updatedAt: string;
}

export interface GtagConsentPayload {
  ad_storage: "granted" | "denied";
  ad_user_data: "granted" | "denied";
  ad_personalization: "granted" | "denied";
  analytics_storage: "granted" | "denied";
  functionality_storage: "granted";
  security_storage: "granted";
}

export function buildGtagConsentPayload(prefs: {
  analytics: boolean;
  marketing: boolean;
}): GtagConsentPayload {
  return {
    ad_storage: prefs.marketing ? "granted" : "denied",
    ad_user_data: prefs.marketing ? "granted" : "denied",
    ad_personalization: prefs.marketing ? "granted" : "denied",
    analytics_storage: prefs.analytics ? "granted" : "denied",
    functionality_storage: "granted",
    security_storage: "granted",
  };
}

export function isConsentPathExcluded(pathname: string): boolean {
  const p = pathname.toLowerCase();
  return (
    p === "/admin" ||
    p.startsWith("/admin/") ||
    p === "/clients" ||
    p.startsWith("/clients/") ||
    p === "/staff" ||
    p.startsWith("/staff/") ||
    p === "/manager" ||
    p.startsWith("/manager/") ||
    p === "/portal" ||
    p.startsWith("/portal/") ||
    p === "/proposal" ||
    p.startsWith("/proposal/") ||
    p.endsWith("-auth") ||
    p === "/auth"
  );
}

export function readStoredConsent(nowMs = Date.now()): ConsentPreferences | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ConsentPreferences> & { expiresAt?: number };
    if (!parsed || typeof parsed !== "object") return null;
    if (typeof parsed.expiresAt === "number" && nowMs > parsed.expiresAt) {
      window.localStorage.removeItem(CONSENT_STORAGE_KEY);
      return null;
    }
    return {
      necessary: true,
      analytics: Boolean(parsed.analytics),
      marketing: Boolean(parsed.marketing),
      updatedAt: typeof parsed.updatedAt === "string" ? parsed.updatedAt : new Date(nowMs).toISOString(),
    };
  } catch {
    return null;
  }
}

export function applyConsentToProviders(prefs: { analytics: boolean; marketing: boolean }) {
  if (typeof window === "undefined") return;
  const payload = buildGtagConsentPayload(prefs);
  const w = window as Window & {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
  };
  w.dataLayer = w.dataLayer || [];
  if (typeof w.gtag === "function") {
    w.gtag("consent", "update", payload);
  } else {
    w.dataLayer.push(["consent", "update", payload]);
  }
  if (typeof w.fbq === "function") {
    w.fbq("consent", prefs.marketing ? "grant" : "revoke");
  }
}

export function saveStoredConsent(prefs: { analytics: boolean; marketing: boolean }): ConsentPreferences {
  const nowMs = Date.now();
  const record: ConsentPreferences = {
    necessary: true,
    analytics: Boolean(prefs.analytics),
    marketing: Boolean(prefs.marketing),
    updatedAt: new Date(nowMs).toISOString(),
  };
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(
        CONSENT_STORAGE_KEY,
        JSON.stringify({ ...record, expiresAt: nowMs + CONSENT_TTL_MS }),
      );
    } catch {
      // Storage blocked
    }
    applyConsentToProviders(record);
    window.dispatchEvent(new CustomEvent(CONSENT_EVENT_NAME, { detail: record }));
  }
  return record;
}

export function openConsentPreferences() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(CONSENT_OPEN_EVENT));
}

/**
 * Inline head bootstrap for Google Consent Mode v2 (default denied for UK/EU GDPR compliance,
 * immediately upgrading if the visitor previously saved explicit consent).
 */
export const CONSENT_MODE_BOOTSTRAP_SCRIPT = `(function(){try{window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=window.gtag||gtag;var a='denied',m='denied';try{var raw=localStorage.getItem('${CONSENT_STORAGE_KEY}');if(raw){var p=JSON.parse(raw);if(p&&(!p.expiresAt||Date.now()<=p.expiresAt)){a=p.analytics?'granted':'denied';m=p.marketing?'granted':'denied';}}}catch(e){}gtag('consent','default',{ad_storage:m,ad_user_data:m,ad_personalization:m,analytics_storage:a,functionality_storage:'granted',security_storage:'granted',wait_for_update:500});}catch(e){}})();`;
