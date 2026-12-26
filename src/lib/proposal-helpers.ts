/**
 * Shared pure helpers for tokenized proposals, E-signatures, auto-invoicing,
 * currency formatting, and 100% real Client Dashboard aggregations.
 */

export interface ProposalLineItem {
  name: string;
  detail: string;
  qty: number;
  price: number;
  lineTotal: number;
}

export interface DashboardProjectRow {
  id: string;
  title: string;
  status: string;
  progress: number;
  due_date: string | null;
}

export interface DashboardTaskRow {
  id: string;
  title: string;
  status: string;
  priority: string;
  progress: number;
  created_at?: string | null;
  updated_at?: string | null;
}

export interface DashboardMilestoneRow {
  id: string;
  status: string;
  due_date: string | null;
  created_at?: string | null;
}

export interface DashboardInvoiceRow {
  id: string;
  currency: string;
  total: number;
  amount_paid: number;
  status: string;
}

export interface DashboardActivityRow {
  id: string;
  action: string;
  description: string | null;
  created_at: string;
}

export function isValidShareToken(token: string | undefined | null): boolean {
  if (typeof token !== "string") return false;
  return /^[a-zA-Z0-9_-]{8,128}$/.test(token.trim());
}

export function formatMoneySymbol(currency: string = "USD", amount: number = 0): string {
  const code = (currency || "USD").trim().toUpperCase();
  const sym =
    code === "USD"
      ? "$"
      : code === "PKR"
        ? "Rs "
        : code === "EUR"
          ? "€"
          : code === "GBP"
            ? "£"
            : code === "AED"
              ? "AED "
              : `${code} `;
  const val = Number(amount);
  const safeVal = Number.isFinite(val) ? val : 0;
  return `${sym}${safeVal.toLocaleString(undefined, {
    minimumFractionDigits: safeVal % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function normalizeProposalItems(raw: unknown): ProposalLineItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry) => {
      const obj = (entry && typeof entry === "object" ? entry : {}) as Record<string, unknown>;
      const name = String(obj["name"] ?? obj["title"] ?? "Scope Item").trim() || "Scope Item";
      const detail = String(obj["detail"] ?? obj["description"] ?? "").trim();
      const rawQty = Number(obj["qty"] ?? obj["hours"] ?? 1);
      const qty = Number.isFinite(rawQty) && rawQty > 0 ? rawQty : 1;
      const rawPrice = Number(obj["price"] ?? obj["rate"] ?? 0);
      const price = Number.isFinite(rawPrice) && rawPrice >= 0 ? rawPrice : 0;
      return {
        name,
        detail,
        qty,
        price,
        lineTotal: Math.round(qty * price * 100) / 100,
      };
    })
    .filter((item) => item.name.length > 0);
}

export function computeProposalTotals(
  items: ProposalLineItem[],
  discount: number = 0,
  fallbackSubtotal: number = 0,
  fallbackTotal: number = 0,
): { subtotal: number; discount: number; total: number } {
  const itemsSum = items.reduce((sum, item) => sum + item.lineTotal, 0);
  const safeFallbackSub = Number.isFinite(Number(fallbackSubtotal)) ? Number(fallbackSubtotal) : 0;
  const safeFallbackTotal = Number.isFinite(Number(fallbackTotal)) ? Number(fallbackTotal) : 0;
  const safeDiscount = Number.isFinite(Number(discount)) && Number(discount) > 0 ? Number(discount) : 0;

  const subtotal = itemsSum > 0 ? Math.round(itemsSum * 100) / 100 : safeFallbackSub;
  const computedTotal = Math.max(0, Math.round((subtotal - safeDiscount) * 100) / 100);
  const total = itemsSum > 0 || safeFallbackTotal === 0 ? computedTotal : safeFallbackTotal;
  return { subtotal, discount: safeDiscount, total };
}

export function isProposalExpired(validUntil: string | null | undefined, nowMs: number = Date.now()): boolean {
  if (!validUntil || !validUntil.trim()) return false;
  const clean = validUntil.trim();
  const parsed = /^\d{4}-\d{2}-\d{2}$/.test(clean)
    ? Date.parse(`${clean}T23:59:59.999Z`)
    : Date.parse(clean);
  if (!Number.isFinite(parsed)) return false;
  return parsed < nowMs;
}

export function buildAutoInvoiceNumber(proposalId: string, createdAtIso?: string): string {
  const dt = createdAtIso ? new Date(createdAtIso) : new Date();
  const y = Number.isFinite(dt.getTime()) ? dt.getUTCFullYear() : new Date().getUTCFullYear();
  const m = String((Number.isFinite(dt.getTime()) ? dt.getUTCMonth() : new Date().getUTCMonth()) + 1).padStart(2, "0");
  const suffix = proposalId.replace(/[^a-zA-Z0-9]/g, "").slice(0, 6).toUpperCase() || "000001";
  return `AYMO-${y}${m}-${suffix}`;
}

export interface TrackerDayBucket {
  label: string;
  dateKey: string;
  activityCount: number;
  taskCount: number;
  totalCount: number;
  heightPct: number;
}

export interface ClientDashboardMetrics {
  totalProjects: number;
  doneProjects: number;
  inProgressProjects: number;
  backlogProjects: number;
  donePct: number;
  inProgressPct: number;
  backlogPct: number;
  avgProgressPct: number;
  totalTasks: number;
  completedTasks: number;
  openMilestones: number;
  approvedMilestones: number;
  billingByCurrency: Array<{
    currency: string;
    total: number;
    paid: number;
    due: number;
  }>;
  primaryCurrency: string;
  primaryTotal: number;
  primaryPaid: number;
  primaryDue: number;
  trackerDays: TrackerDayBucket[];
}

function toUtcDateKey(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return null;
  return d.toISOString().slice(0, 10);
}

/**
 * Pure real-data aggregation engine for `/clients/dashboard`.
 * Never injects placeholder percentages, fake project counts, or synthetic bars.
 */
export function buildClientDashboardMetrics(params: {
  projects: DashboardProjectRow[];
  tasks: DashboardTaskRow[];
  milestones: DashboardMilestoneRow[];
  invoices: DashboardInvoiceRow[];
  activities: DashboardActivityRow[];
  nowMs?: number;
}): ClientDashboardMetrics {
  const { projects, tasks, milestones, invoices, activities, nowMs = Date.now() } = params;
  const totalProjects = projects.length;

  const isDone = (status: string) => {
    const s = (status || "").toLowerCase();
    return s === "completed" || s === "done" || s === "delivered" || s === "closed";
  };
  const isInProgress = (status: string) => {
    const s = (status || "").toLowerCase();
    return s === "in_progress" || s === "active" || s === "planning" || s === "review";
  };

  const doneProjects = projects.filter((p) => isDone(p.status)).length;
  const inProgressProjects = projects.filter((p) => !isDone(p.status) && isInProgress(p.status)).length;
  const backlogProjects = Math.max(0, totalProjects - doneProjects - inProgressProjects);

  const donePct = totalProjects > 0 ? Math.round((doneProjects / totalProjects) * 100) : 0;
  const inProgressPct = totalProjects > 0 ? Math.round((inProgressProjects / totalProjects) * 100) : 0;
  const backlogPct = totalProjects > 0 ? Math.round((backlogProjects / totalProjects) * 100) : 0;
  const avgProgressPct =
    totalProjects > 0
      ? Math.round(
          projects.reduce((sum, p) => sum + Math.min(100, Math.max(0, Number(p.progress || 0))), 0) /
            totalProjects,
        )
      : 0;

  const completedTasks = tasks.filter((t) => isDone(t.status) || Number(t.progress) >= 100).length;
  const approvedMilestones = milestones.filter((m) => isDone(m.status)).length;
  const openMilestones = Math.max(0, milestones.length - approvedMilestones);

  // Billing grouped by currency so multi-currency invoices never add PKR + USD together
  const currencyMap = new Map<string, { total: number; paid: number; due: number }>();
  for (const inv of invoices) {
    const code = (inv.currency || "USD").trim().toUpperCase();
    const bucket = currencyMap.get(code) ?? { total: 0, paid: 0, due: 0 };
    const total = Number(inv.total || 0);
    const paid = Number(inv.amount_paid || 0);
    bucket.total += total;
    bucket.paid += paid;
    bucket.due += Math.max(0, total - paid);
    currencyMap.set(code, bucket);
  }
  const billingByCurrency = Array.from(currencyMap.entries()).map(([currency, v]) => ({
    currency,
    total: Math.round(v.total * 100) / 100,
    paid: Math.round(v.paid * 100) / 100,
    due: Math.round(v.due * 100) / 100,
  }));
  const primary = billingByCurrency[0] ?? { currency: "USD", total: 0, paid: 0, due: 0 };

  // Build real 6-day activity + task update bars
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const rawBuckets: Array<{ label: string; dateKey: string; activityCount: number; taskCount: number }> = [];
  const bucketIndex = new Map<string, number>();

  for (let i = 5; i >= 0; i--) {
    const d = new Date(nowMs - i * 86_400_000);
    const dateKey = d.toISOString().slice(0, 10);
    const label = dayNames[d.getUTCDay()] ?? dateKey.slice(5);
    bucketIndex.set(dateKey, rawBuckets.length);
    rawBuckets.push({ label, dateKey, activityCount: 0, taskCount: 0 });
  }

  for (const act of activities) {
    const k = toUtcDateKey(act.created_at);
    const idx = k ? bucketIndex.get(k) : undefined;
    if (idx !== undefined && rawBuckets[idx]) {
      rawBuckets[idx].activityCount += 1;
    }
  }

  for (const t of tasks) {
    const k = toUtcDateKey(t.updated_at || t.created_at);
    const idx = k ? bucketIndex.get(k) : undefined;
    if (idx !== undefined && rawBuckets[idx]) {
      rawBuckets[idx].taskCount += 1;
    }
  }

  const maxCount = Math.max(
    1,
    ...rawBuckets.map((b) => b.activityCount + b.taskCount),
  );

  const trackerDays: TrackerDayBucket[] = rawBuckets.map((b) => {
    const totalCount = b.activityCount + b.taskCount;
    return {
      ...b,
      totalCount,
      heightPct: totalCount > 0 ? Math.max(16, Math.round((totalCount / maxCount) * 100)) : 0,
    };
  });

  return {
    totalProjects,
    doneProjects,
    inProgressProjects,
    backlogProjects,
    donePct,
    inProgressPct,
    backlogPct,
    avgProgressPct,
    totalTasks: tasks.length,
    completedTasks,
    openMilestones,
    approvedMilestones,
    billingByCurrency,
    primaryCurrency: primary.currency,
    primaryTotal: primary.total,
    primaryPaid: primary.paid,
    primaryDue: primary.due,
    trackerDays,
  };
}
