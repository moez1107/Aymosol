export interface SavedJourneyItem {
  kind: "audit" | "compare" | "scope" | "brief";
  label: string;
  href: string;
  summary: string;
  savedAt: string;
}

const STORAGE_KEY = "aymo_last_journey_v1";
const TTL_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

export function saveJourneyItem(item: Omit<SavedJourneyItem, "savedAt">): void {
  if (typeof window === "undefined") return;
  try {
    const payload: SavedJourneyItem = {
      ...item,
      savedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Ignore storage quota or private browsing restrictions
  }
}

export function loadJourneyItem(nowMs = Date.now()): SavedJourneyItem | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedJourneyItem>;
    if (!parsed.label || !parsed.href || !parsed.savedAt || !parsed.kind) return null;
    const ts = Date.parse(parsed.savedAt);
    if (!Number.isFinite(ts) || nowMs - ts > TTL_MS) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return {
      kind: parsed.kind,
      label: parsed.label,
      href: parsed.href,
      summary: parsed.summary || "",
      savedAt: parsed.savedAt,
    };
  } catch {
    return null;
  }
}

export function clearJourneyItem(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}
