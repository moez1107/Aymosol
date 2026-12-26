import type { AttributionData } from "./drip-attribution.ts";

/* ─────────────────────────────────────────────────────────────
 * 1. SMART LEAD SCORING (Hot / Warm / Cold)
 * ───────────────────────────────────────────────────────────── */

export type LeadTemperature = "hot" | "warm" | "cold";

export interface LeadScoreResult {
  score: number; // 0-100
  temperature: LeadTemperature;
  reasons: string[];
}

export function extractBudgetUsdEstimate(rawBudget?: string | null, explicitValueUsd?: number | null): number {
  if (typeof explicitValueUsd === "number" && Number.isFinite(explicitValueUsd) && explicitValueUsd > 0) {
    return explicitValueUsd;
  }
  const text = (rawBudget || "").toLowerCase().replace(/,/g, "");
  if (!text) return 0;
  const nums = [...text.matchAll(/(\d+(?:\.\d+)?)\s*(k)?/g)].map((m) => {
    const val = Number.parseFloat(m[1] || "0");
    return m[2] === "k" ? val * 1000 : val;
  });
  if (nums.length === 0) return 0;
  const maxVal = Math.max(...nums);
  if (text.includes("pkr") || text.includes("rs")) {
    return Math.round(maxVal / 280);
  }
  if (text.includes("gbp") || text.includes("£")) {
    return Math.round(maxVal * 1.28);
  }
  if (text.includes("eur") || text.includes("€")) {
    return Math.round(maxVal * 1.09);
  }
  return Math.round(maxVal);
}

export function calculateLeadScore(params: {
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  source?: string | null;
  stage?: string | null;
  budgetText?: string | null;
  valueUsd?: number | null;
  attribution?: AttributionData | null;
  notes?: string | null;
  hasReferral?: boolean;
}): LeadScoreResult {
  let score = 15; // baseline valid inbound inquiry
  const reasons: string[] = [];

  const estUsd = extractBudgetUsdEstimate(params.budgetText, params.valueUsd);
  if (estUsd >= 5000) {
    score += 32;
    reasons.push("High budget ($5k+)");
  } else if (estUsd >= 2000) {
    score += 24;
    reasons.push("Strong budget ($2k+)");
  } else if (estUsd >= 800) {
    score += 14;
    reasons.push("Qualified budget ($800+)");
  } else if (estUsd > 0) {
    score += 6;
    reasons.push("Budget disclosed");
  }

  const src = (params.source || "").toLowerCase();
  if (src.includes("booking")) {
    score += 22;
    reasons.push("Booked discovery call");
  } else if (src.includes("quote")) {
    score += 18;
    reasons.push("Requested formal quote");
  } else if (src.includes("audit")) {
    score += 14;
    reasons.push("Completed website audit");
  } else if (src.includes("calculator") || src.includes("roi")) {
    score += 12;
    reasons.push("Used ROI calculator");
  }

  const notesText = (params.notes || "").toLowerCase();
  if (
    params.hasReferral ||
    src.includes("referral") ||
    notesText.includes("[ref:")
  ) {
    score += 16;
    reasons.push("Client referral");
  }

  if (
    params.attribution?.gclid ||
    params.attribution?.fbclid ||
    (params.attribution?.utm_medium || "").toLowerCase().includes("cpc") ||
    notesText.includes("gclid") ||
    notesText.includes("fbclid")
  ) {
    score += 12;
    reasons.push("Paid ad intent");
  }

  if (params.phone && params.phone.replace(/\D/g, "").length >= 9) {
    score += 10;
    reasons.push("Direct phone/WhatsApp");
  }
  if (params.company && params.company.trim().length >= 2) {
    score += 6;
    reasons.push("Company provided");
  }

  const email = (params.email || "").trim().toLowerCase();
  const domain = email.split("@")[1] || "";
  const freeProviders = new Set(["gmail.com", "yahoo.com", "hotmail.com", "outlook.com", "icloud.com"]);
  if (domain && domain.includes(".") && !freeProviders.has(domain)) {
    score += 8;
    reasons.push("Work email domain");
  }

  const stage = (params.stage || "").toLowerCase();
  if (stage === "proposal" || stage === "qualified") {
    score += 12;
    reasons.push(`Active stage: ${stage}`);
  } else if (stage === "contacted") {
    score += 5;
  } else if (stage === "won") {
    score = 100;
    reasons.push("Closed Won");
  } else if (stage === "lost") {
    score = 5;
  }

  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const temperature: LeadTemperature =
    clamped >= 70 ? "hot" : clamped >= 40 ? "warm" : "cold";

  return { score: clamped, temperature, reasons };
}

/* ─────────────────────────────────────────────────────────────
 * 2. REAL CALENDAR BOOKING SLOTS & MEETING LINK
 * ───────────────────────────────────────────────────────────── */

export const DEFAULT_BOOKING_SLOTS = [
  "10:00",
  "10:30",
  "11:00",
  "11:30",
  "12:00",
  "13:00",
  "14:00",
  "14:30",
  "15:00",
  "15:30",
  "16:00",
  "16:30",
  "17:00",
  "17:30",
  "18:00",
];

export function formatSlotLabel(slot24: string): string {
  const [hStr, mStr] = slot24.split(":");
  const h = Number.parseInt(hStr || "0", 10);
  const m = mStr || "00";
  const period = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${m} ${period}`;
}

export function getBookableDates(daysAhead = 14, nowDate = new Date()): string[] {
  const dates: string[] = [];
  const start = new Date(Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth(), nowDate.getUTCDate()));
  for (let i = 0; i < daysAhead + 4 && dates.length < daysAhead; i += 1) {
    const d = new Date(start.getTime() + i * 86_400_000);
    // Exclude Sundays (0)
    if (d.getUTCDay() === 0) continue;
    dates.push(d.toISOString().slice(0, 10));
  }
  return dates;
}

export function getAvailableSlotsForDate(
  dateStr: string,
  bookedSlots: string[],
  nowDate = new Date(),
): Array<{ time: string; label: string; available: boolean }> {
  const booked = new Set(bookedSlots.map((s) => s.trim().slice(0, 5)));
  const todayIso = nowDate.toISOString().slice(0, 10);
  const isToday = dateStr === todayIso;
  // Minimum 2-hour lead time if booking today (evaluated in PKT UTC+5)
  const nowPktMinutes = ((nowDate.getUTCHours() + 5) % 24) * 60 + nowDate.getUTCMinutes() + 120;

  return DEFAULT_BOOKING_SLOTS.map((time) => {
    const [hStr, mStr] = time.split(":");
    const slotMinutes = Number.parseInt(hStr || "0", 10) * 60 + Number.parseInt(mStr || "0", 10);
    const tooSoon = isToday && slotMinutes <= nowPktMinutes;
    return {
      time,
      label: formatSlotLabel(time),
      available: !booked.has(time) && !tooSoon,
    };
  });
}

export function generateMeetingUrl(bookingSeed: string, meetingType: string): string | null {
  if (meetingType.toLowerCase() === "phone" || meetingType.toLowerCase() === "whatsapp") {
    return null;
  }
  const clean = bookingSeed.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12) || "call";
  return `https://meet.jit.si/aymo-digital-${clean}`;
}

export function buildBookingIcs(params: {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM (PKT UTC+5)
  title: string;
  description: string;
  location: string;
}): string {
  const [y, mo, d] = params.date.split("-").map(Number);
  const [h, mi] = params.time.split(":").map(Number);
  const startUtcMs = Date.UTC(y || 2026, (mo || 1) - 1, d || 1, (h || 10) - 5, mi || 0, 0);
  const endUtcMs = startUtcMs + 30 * 60_000;
  const toIcs = (ms: number) =>
    new Date(ms).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const esc = (s: string) => s.replace(/[\r\n]+/g, "\\n").replace(/[,;]/g, "\\$&");

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Aymo Digital//Booking//EN",
    "BEGIN:VEVENT",
    `UID:${params.id}@aymo.digital`,
    `DTSTAMP:${toIcs(Date.now())}`,
    `DTSTART:${toIcs(startUtcMs)}`,
    `DTEND:${toIcs(endUtcMs)}`,
    `SUMMARY:${esc(params.title)}`,
    `DESCRIPTION:${esc(params.description)}`,
    `LOCATION:${esc(params.location)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n");
}

/* ─────────────────────────────────────────────────────────────
 * 3. CLIENT REFERRAL & AFFILIATE ENGINE
 * ───────────────────────────────────────────────────────────── */

export interface ReferralCodeRecord {
  code: string;
  clientId: string;
  clientName: string;
  clientEmail: string;
  ratePct: number;
  createdAt: string;
}

export interface ReferralCommissionRecord {
  id: string;
  code: string;
  referrerClientId: string;
  referrerEmail: string;
  invoiceId: string;
  invoiceNumber: string;
  referredClientName: string;
  paidAmount: number;
  currency: string;
  ratePct: number;
  commissionAmount: number;
  status: "pending" | "paid";
  createdAt: string;
  paidAt?: string;
}

export interface ReferralStoreState {
  enabled: boolean;
  defaultRatePct: number;
  codes: ReferralCodeRecord[];
  commissions: ReferralCommissionRecord[];
}

export const DEFAULT_REFERRAL_STORE: ReferralStoreState = {
  enabled: true,
  defaultRatePct: 10,
  codes: [],
  commissions: [],
};

export function generateReferralCode(name: string, seed: string): string {
  const prefix = (name || "AYMO")
    .toUpperCase()
    .replace(/[^A-Z]/g, "")
    .slice(0, 4) || "AYMO";
  const suffix = (seed || "0000")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(-4)
    .padStart(4, "X");
  return `${prefix}-${suffix}`;
}

export function normalizeReferralCode(raw: string | null | undefined): string {
  if (!raw) return "";
  const clean = raw.toUpperCase().replace(/[^A-Z0-9-]/g, "").slice(0, 24);
  return clean.length >= 4 ? clean : "";
}

export function formatReferralMarker(code: string): string {
  return `[REF:${normalizeReferralCode(code)}]`;
}

export function parseReferralMarker(text: string | null | undefined): string | null {
  if (!text) return null;
  const match = text.match(/\[REF:([A-Z0-9-]{4,24})\]/i);
  return match?.[1] ? normalizeReferralCode(match[1]) : null;
}

export function computeReferralCommission(paidAmount: number, ratePct: number): number {
  const amt = Math.max(0, Number(paidAmount || 0));
  const rate = Math.max(0, Math.min(50, Number(ratePct || 0)));
  return Number(((amt * rate) / 100).toFixed(2));
}

/* ─────────────────────────────────────────────────────────────
 * 4. RETAINERS & PROJECT PROFIT TRACKER
 * ───────────────────────────────────────────────────────────── */

export type BillingCycle = "monthly" | "quarterly" | "yearly";

export interface RetainerRecord {
  id: string;
  clientId?: string | null;
  clientName: string;
  clientEmail: string;
  service: string;
  amount: number;
  currency: string;
  cycle: BillingCycle;
  nextBillingDate: string; // YYYY-MM-DD
  status: "active" | "paused" | "cancelled";
  autoSendEmail: boolean;
  lastInvoicedAt?: string;
  lastInvoiceNumber?: string;
  createdAt: string;
}

export interface ProjectCostRecord {
  projectId: string;
  teamCost: number;
  toolCost: number;
  otherCost: number;
  currency: string;
  notes?: string;
  updatedAt: string;
}

export function advanceBillingDate(dateIso: string, cycle: BillingCycle): string {
  const [y, m, d] = dateIso.slice(0, 10).split("-").map(Number);
  const base = new Date(Date.UTC(y || 2026, (m || 1) - 1, d || 1));
  const addMonths = cycle === "yearly" ? 12 : cycle === "quarterly" ? 3 : 1;
  base.setUTCMonth(base.getUTCMonth() + addMonths);
  return base.toISOString().slice(0, 10);
}

export function computeRetainerSummary(
  retainers: RetainerRecord[],
  todayIso = new Date().toISOString().slice(0, 10),
): {
  activeCount: number;
  dueTodayCount: number;
  mrrUsdApprox: number;
  arrUsdApprox: number;
} {
  let activeCount = 0;
  let dueTodayCount = 0;
  let mrr = 0;
  for (const r of retainers) {
    if (r.status !== "active") continue;
    activeCount += 1;
    if (r.nextBillingDate <= todayIso) dueTodayCount += 1;
    const divisor = r.cycle === "yearly" ? 12 : r.cycle === "quarterly" ? 3 : 1;
    const monthly = Number(r.amount || 0) / divisor;
    const cur = (r.currency || "USD").toUpperCase();
    const usdFactor = cur === "GBP" ? 1.28 : cur === "EUR" ? 1.09 : cur === "PKR" ? 1 / 280 : cur === "AED" ? 1 / 3.67 : 1;
    mrr += monthly * usdFactor;
  }
  const roundedMrr = Number(mrr.toFixed(2));
  return {
    activeCount,
    dueTodayCount,
    mrrUsdApprox: roundedMrr,
    arrUsdApprox: Number((roundedMrr * 12).toFixed(2)),
  };
}

export function computeProjectProfit(params: {
  revenue: number;
  teamCost: number;
  toolCost: number;
  otherCost: number;
}): {
  revenue: number;
  totalCost: number;
  netProfit: number;
  marginPct: number;
  health: "profitable" | "break_even" | "loss";
} {
  const revenue = Math.max(0, Number(params.revenue || 0));
  const totalCost = Number(
    (
      Math.max(0, Number(params.teamCost || 0)) +
      Math.max(0, Number(params.toolCost || 0)) +
      Math.max(0, Number(params.otherCost || 0))
    ).toFixed(2),
  );
  const netProfit = Number((revenue - totalCost).toFixed(2));
  const marginPct = revenue > 0 ? Number(((netProfit / revenue) * 100).toFixed(1)) : totalCost > 0 ? -100 : 0;
  const health = netProfit > 0 ? "profitable" : netProfit < 0 ? "loss" : "break_even";
  return { revenue, totalCost, netProfit, marginPct, health };
}
