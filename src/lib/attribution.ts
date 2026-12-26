import {
  formatAttributionBlock,
  sanitizeAttribution,
  type AttributionData,
} from "@/lib/drip-attribution";

const STORAGE_KEY = "aymo_attribution_v1";
const REF_STORAGE_KEY = "aymo_ref_code_v1";
const TTL_MS = 30 * 24 * 60 * 60 * 1000;

interface StoredAttribution {
  data: AttributionData;
  expiresAt: number;
}

function readStored(): AttributionData | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StoredAttribution;
    if (!parsed || typeof parsed !== "object" || Date.now() > Number(parsed.expiresAt || 0)) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return sanitizeAttribution(parsed.data) ?? null;
  } catch {
    return null;
  }
}

function writeStored(data: AttributionData) {
  if (typeof window === "undefined") return;
  try {
    const payload: StoredAttribution = {
      data,
      expiresAt: Date.now() + TTL_MS,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Storage full or blocked
  }
}

/**
 * Captures UTM parameters, Meta `fbclid`, Google `gclid`, initial landing page,
 * and external referrer into localStorage (30-day TTL).
 * Preserves existing non-direct attribution unless a new paid/campaign click arrives.
 */
export function captureAttributionFromLocation(pathname?: string, searchStr?: string): AttributionData | null {
  if (typeof window === "undefined") return null;

  const search = new URLSearchParams(searchStr ?? window.location.search ?? "");
  const incomingRef = (search.get("ref") || "").toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
  if (incomingRef.length >= 4) {
    try {
      window.localStorage.setItem(
        REF_STORAGE_KEY,
        JSON.stringify({ code: incomingRef, expiresAt: Date.now() + TTL_MS }),
      );
    } catch {
      // ignore storage quota errors
    }
  }
  const landingPage = `${pathname ?? window.location.pathname}${searchStr ?? window.location.search ?? ""}`.slice(0, 180);

  let extReferrer: string | undefined;
  try {
    const ref = document.referrer || "";
    if (ref && new URL(ref).hostname !== window.location.hostname) {
      extReferrer = ref.slice(0, 180);
    }
  } catch {
    extReferrer = undefined;
  }

  const incoming = sanitizeAttribution({
    utm_source: search.get("utm_source") || undefined,
    utm_medium: search.get("utm_medium") || undefined,
    utm_campaign: search.get("utm_campaign") || undefined,
    utm_term: search.get("utm_term") || undefined,
    utm_content: search.get("utm_content") || undefined,
    fbclid: search.get("fbclid") || undefined,
    gclid: search.get("gclid") || undefined,
  });

  const existing = readStored();
  const hasPaidClick = Boolean(incoming?.fbclid || incoming?.gclid || incoming?.utm_campaign || incoming?.utm_source);

  if (existing && !hasPaidClick) {
    // Fill missing referrer/landing_page without overwriting first-touch campaign
    if (!existing.referrer && extReferrer) {
      const merged = { ...existing, referrer: extReferrer };
      writeStored(merged);
      return merged;
    }
    return existing;
  }

  const next = sanitizeAttribution({
    ...(incoming || {}),
    landing_page: landingPage || "/",
    referrer: extReferrer || existing?.referrer,
    captured_at: new Date().toISOString(),
  });

  if (next) {
    writeStored(next);
    return next;
  }
  return existing;
}

export function getStoredAttribution(): AttributionData | null {
  return readStored() ?? captureAttributionFromLocation();
}

export function getStoredReferralCode(): string | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(REF_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { code?: string; expiresAt?: number };
    if (!parsed.code || Date.now() > Number(parsed.expiresAt || 0)) {
      window.localStorage.removeItem(REF_STORAGE_KEY);
      return null;
    }
    return parsed.code;
  } catch {
    return null;
  }
}

export function appendAttributionNote(baseMessage: string): string {
  const parts: string[] = [];
  const trimmed = baseMessage.trim();
  if (trimmed) parts.push(trimmed);
  const ref = getStoredReferralCode();
  if (ref && !trimmed.toUpperCase().includes(`[REF:${ref}]`)) {
    parts.push(`[REF:${ref}]`);
  }
  const block = formatAttributionBlock(getStoredAttribution());
  if (block) parts.push(block);
  return parts.join("\n\n");
}
