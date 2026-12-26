import crypto from "node:crypto";
import { decryptSecret, encryptSecret } from "./backup-crypto.server.ts";
import { getSecuritySecret } from "./admin-security-crypto.server.ts";
import { sendUnifiedEmail } from "./integrations.server.ts";
import {
  advanceBillingDate,
  calculateLeadScore,
  computeProjectProfit,
  computeReferralCommission,
  computeRetainerSummary,
  DEFAULT_REFERRAL_STORE,
  generateReferralCode,
  normalizeReferralCode,
  parseReferralMarker,
  type BillingCycle,
  type ProjectCostRecord,
  type ReferralCodeRecord,
  type ReferralCommissionRecord,
  type ReferralStoreState,
  type RetainerRecord,
} from "./growth-ops-helpers.ts";
import { buildInvoiceShareEmailMessages, formatMoney } from "./payments-helpers.ts";
import { sendPushToRole } from "./web-push.server.ts";
import {
  getSupabaseServerConfigIssue,
  isSupabaseServerReady,
} from "../integrations/supabase/server-env.ts";

const REFERRAL_KEY = "REFERRAL_LEDGER_JSON";
const RETAINERS_KEY = "RETAINERS_JSON";
const PROJECT_COSTS_KEY = "PROJECT_COSTS_JSON";
const DEFAULT_ORIGIN = "https://www.aymo.digital";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function getAdminDb(): Promise<any | null> {
  if (!isSupabaseServerReady() || getSupabaseServerConfigIssue()) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
  return supabaseAdmin;
}

async function readVaultJson<T>(key: string, fallback: T): Promise<T> {
  const db = await getAdminDb();
  if (!db) return fallback;
  try {
    const { data, error } = await db
      .from("integration_credentials")
      .select("secret_enc, enabled")
      .eq("key", key)
      .maybeSingle();
    if (error || !data?.enabled || !data.secret_enc) return fallback;
    const raw = decryptSecret(String(data.secret_enc), getSecuritySecret()).toString("utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeVaultJson(params: {
  key: string;
  label: string;
  value: unknown;
  hint: string;
  userId?: string | null;
}): Promise<boolean> {
  const db = await getAdminDb();
  if (!db) return false;
  try {
    const secretEnc = encryptSecret(JSON.stringify(params.value), getSecuritySecret());
    const { error } = await db.from("integration_credentials").upsert({
      key: params.key,
      category: "automation",
      label: params.label,
      secret_enc: secretEnc,
      masked_hint: params.hint,
      is_secret: true,
      enabled: true,
      updated_by: params.userId ?? null,
      updated_at: new Date().toISOString(),
    });
    return !error;
  } catch {
    return false;
  }
}

/* ─────────────────────────────────────────────────────────────
 * 1. CLIENT REFERRAL LEDGER
 * ───────────────────────────────────────────────────────────── */

export async function loadReferralStore(): Promise<ReferralStoreState> {
  const stored = await readVaultJson<Partial<ReferralStoreState>>(
    REFERRAL_KEY,
    DEFAULT_REFERRAL_STORE,
  );
  return {
    enabled: stored.enabled !== false,
    defaultRatePct:
      typeof stored.defaultRatePct === "number" && stored.defaultRatePct >= 1 && stored.defaultRatePct <= 50
        ? stored.defaultRatePct
        : 10,
    codes: Array.isArray(stored.codes) ? stored.codes : [],
    commissions: Array.isArray(stored.commissions) ? stored.commissions : [],
  };
}

async function saveReferralStore(store: ReferralStoreState, userId?: string | null) {
  return writeVaultJson({
    key: REFERRAL_KEY,
    label: "Client Referral & Commission Ledger",
    value: store,
    hint: `${store.codes.length} codes / ${store.commissions.length} rewards`,
    userId: userId ?? null,
  });
}

export async function getOrCreateClientReferralProfile(params: {
  clientId: string;
  clientName: string;
  clientEmail: string;
  origin?: string;
}): Promise<{
  record: ReferralCodeRecord;
  referralLink: string;
  commissions: ReferralCommissionRecord[];
  stats: {
    referredLeads: number;
    pendingCommission: number;
    paidCommission: number;
    totalEarned: number;
  };
}> {
  const store = await loadReferralStore();
  let existing = store.codes.find(
    (c) =>
      c.clientId === params.clientId ||
      c.clientEmail.toLowerCase() === params.clientEmail.toLowerCase(),
  );

  if (!existing) {
    let code = generateReferralCode(params.clientName, params.clientId);
    let attempt = 1;
    while (store.codes.some((c) => c.code === code) && attempt < 20) {
      code = generateReferralCode(params.clientName, crypto.randomBytes(2).toString("hex"));
      attempt += 1;
    }
    existing = {
      code,
      clientId: params.clientId,
      clientName: params.clientName,
      clientEmail: params.clientEmail.toLowerCase(),
      ratePct: store.defaultRatePct,
      createdAt: new Date().toISOString(),
    };
    store.codes.unshift(existing);
    await saveReferralStore(store);
  }

  const base = (params.origin || DEFAULT_ORIGIN).replace(/\/+$/, "");
  const referralLink = `${base}/?ref=${encodeURIComponent(existing.code)}`;

  const commissions = store.commissions.filter(
    (cm) => cm.referrerClientId === existing!.clientId || cm.code === existing!.code,
  );
  const pendingCommission = Number(
    commissions
      .filter((c) => c.status === "pending")
      .reduce((acc, c) => acc + Number(c.commissionAmount || 0), 0)
      .toFixed(2),
  );
  const paidCommission = Number(
    commissions
      .filter((c) => c.status === "paid")
      .reduce((acc, c) => acc + Number(c.commissionAmount || 0), 0)
      .toFixed(2),
  );

  let referredLeads = 0;
  const db = await getAdminDb();
  if (db) {
    const { data } = await db
      .from("leads")
      .select("id, notes")
      .ilike("notes", `%[REF:${existing.code}]%`)
      .limit(200);
    referredLeads = Array.isArray(data) ? data.length : 0;
  }

  return {
    record: existing,
    referralLink,
    commissions,
    stats: {
      referredLeads,
      pendingCommission,
      paidCommission,
      totalEarned: Number((pendingCommission + paidCommission).toFixed(2)),
    },
  };
}

export async function recordReferralCommissionForPaidInvoice(params: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  invoice: any;
  amountPaid: number;
}): Promise<{ credited: boolean; commission?: ReferralCommissionRecord }> {
  try {
    const store = await loadReferralStore();
    if (!store.enabled || store.codes.length === 0) return { credited: false };

    const invoiceId = String(params.invoice.id);
    if (store.commissions.some((c) => c.invoiceId === invoiceId)) {
      return { credited: false }; // idempotent
    }

    // 1. Check invoice notes for [REF:CODE]
    let refCode = parseReferralMarker(params.invoice.notes ? String(params.invoice.notes) : "");

    // 2. Otherwise check client admin_notes or matching lead notes by client_email
    const db = await getAdminDb();
    if (!refCode && db && params.invoice.client_id) {
      const { data: cRow } = await db
        .from("portal_clients")
        .select("admin_notes")
        .eq("id", params.invoice.client_id)
        .maybeSingle();
      if (cRow?.admin_notes) {
        refCode = parseReferralMarker(String(cRow.admin_notes));
      }
    }
    if (!refCode && db && params.invoice.client_email) {
      const { data: lRows } = await db
        .from("leads")
        .select("notes")
        .eq("email", String(params.invoice.client_email).trim().toLowerCase())
        .order("created_at", { ascending: false })
        .limit(5);
      if (Array.isArray(lRows)) {
        for (const lr of lRows) {
          const parsed = parseReferralMarker(lr.notes ? String(lr.notes) : "");
          if (parsed) {
            refCode = parsed;
            break;
          }
        }
      }
    }

    if (!refCode) return { credited: false };
    const referrer = store.codes.find((c) => c.code === normalizeReferralCode(refCode));
    if (!referrer) return { credited: false };

    // Prevent self-referral payouts
    const payerEmail = String(params.invoice.client_email || "").trim().toLowerCase();
    if (payerEmail && payerEmail === referrer.clientEmail.toLowerCase()) {
      return { credited: false };
    }

    const commissionAmount = computeReferralCommission(params.amountPaid, referrer.ratePct);
    if (commissionAmount <= 0) return { credited: false };

    const currency = String(params.invoice.currency || "USD").toUpperCase();
    const record: ReferralCommissionRecord = {
      id: crypto.randomBytes(6).toString("hex"),
      code: referrer.code,
      referrerClientId: referrer.clientId,
      referrerEmail: referrer.clientEmail,
      invoiceId,
      invoiceNumber: String(params.invoice.number || "INV"),
      referredClientName: String(params.invoice.client_name || "Client"),
      paidAmount: Number(params.amountPaid),
      currency,
      ratePct: referrer.ratePct,
      commissionAmount,
      status: "pending",
      createdAt: new Date().toISOString(),
    };

    store.commissions.unshift(record);
    await saveReferralStore(store);

    const formatted = formatMoney(commissionAmount, currency);
    void sendPushToRole({
      roles: ["client"],
      email: referrer.clientEmail,
      kind: "invoice_paid",
      title: `You earned ${formatted} referral reward!`,
      body: `${record.referredClientName} paid Invoice #${record.invoiceNumber} using your code ${referrer.code}.`,
      url: "/clients/referrals",
      tag: `ref-reward-${record.id}`,
    }).catch(() => {});

    void sendPushToRole({
      roles: ["admin"],
      kind: "invoice_paid",
      title: `Referral reward logged: ${formatted}`,
      body: `${referrer.clientName} (${referrer.code}) earned ${referrer.ratePct}% on #${record.invoiceNumber}.`,
      url: "/admin/growth",
      tag: `admin-ref-${record.id}`,
    }).catch(() => {});

    return { credited: true, commission: record };
  } catch {
    return { credited: false };
  }
}

export async function markReferralCommissionPaid(commissionId: string, userId: string) {
  const store = await loadReferralStore();
  const target = store.commissions.find((c) => c.id === commissionId);
  if (!target) return { ok: false as const, error: "Commission record not found." };
  target.status = "paid";
  target.paidAt = new Date().toISOString();
  const saved = await saveReferralStore(store, userId);
  return saved ? { ok: true as const, commission: target } : { ok: false as const, error: "Could not save ledger." };
}

export async function updateReferralDefaultRate(ratePct: number, enabled: boolean, userId: string) {
  const store = await loadReferralStore();
  store.defaultRatePct = Math.max(1, Math.min(50, Math.round(ratePct)));
  store.enabled = Boolean(enabled);
  const saved = await saveReferralStore(store, userId);
  return saved ? { ok: true as const, store } : { ok: false as const, error: "Could not save settings." };
}

/* ─────────────────────────────────────────────────────────────
 * 2. RETAINER SUBSCRIPTIONS & RECURRING AUTO-INVOICES
 * ───────────────────────────────────────────────────────────── */

export async function loadRetainers(): Promise<RetainerRecord[]> {
  const list = await readVaultJson<RetainerRecord[]>(RETAINERS_KEY, []);
  return Array.isArray(list) ? list : [];
}

async function saveRetainers(list: RetainerRecord[], userId?: string | null) {
  return writeVaultJson({
    key: RETAINERS_KEY,
    label: "Recurring Retainer Subscriptions",
    value: list,
    hint: `${list.filter((r) => r.status === "active").length} active retainers`,
    userId: userId ?? null,
  });
}

export async function createRetainer(params: {
  clientId?: string | null;
  clientName: string;
  clientEmail: string;
  service: string;
  amount: number;
  currency: string;
  cycle: BillingCycle;
  nextBillingDate: string;
  autoSendEmail: boolean;
  userId: string;
}) {
  const list = await loadRetainers();
  const record: RetainerRecord = {
    id: crypto.randomBytes(6).toString("hex"),
    clientId: params.clientId ?? null,
    clientName: params.clientName.trim(),
    clientEmail: params.clientEmail.trim().toLowerCase(),
    service: params.service.trim(),
    amount: Math.max(1, Number(params.amount)),
    currency: (params.currency || "USD").toUpperCase(),
    cycle: params.cycle,
    nextBillingDate: params.nextBillingDate.slice(0, 10),
    status: "active",
    autoSendEmail: params.autoSendEmail,
    createdAt: new Date().toISOString(),
  };
  list.unshift(record);
  const ok = await saveRetainers(list, params.userId);
  return ok ? { ok: true as const, record } : { ok: false as const, error: "Could not save retainer." };
}

export async function updateRetainerStatus(
  id: string,
  status: "active" | "paused" | "cancelled",
  userId: string,
) {
  const list = await loadRetainers();
  const found = list.find((r) => r.id === id);
  if (!found) return { ok: false as const, error: "Retainer not found." };
  found.status = status;
  const ok = await saveRetainers(list, userId);
  return ok ? { ok: true as const, record: found } : { ok: false as const, error: "Could not update retainer." };
}

export async function deleteRetainer(id: string, userId: string) {
  const list = await loadRetainers();
  const next = list.filter((r) => r.id !== id);
  const ok = await saveRetainers(next, userId);
  return ok ? { ok: true as const } : { ok: false as const, error: "Could not delete retainer." };
}

export async function runDueRetainerInvoices(origin?: string): Promise<{
  ok: boolean;
  generated: number;
  skipped: number;
  errors: string[];
}> {
  const db = await getAdminDb();
  if (!db) {
    return { ok: false, generated: 0, skipped: 0, errors: ["Database not configured."] };
  }
  const retainers = await loadRetainers();
  const todayIso = new Date().toISOString().slice(0, 10);
  const baseOrigin = (origin || DEFAULT_ORIGIN).replace(/\/+$/, "");

  let generated = 0;
  let skipped = 0;
  const errors: string[] = [];
  let changed = false;

  for (const r of retainers) {
    if (r.status !== "active" || r.nextBillingDate > todayIso) {
      skipped += 1;
      continue;
    }

    const cycleTag = `${r.id}-${r.nextBillingDate}`;
    const invoiceNumber = `RET-${r.nextBillingDate.replace(/-/g, "").slice(2)}-${r.id.slice(0, 4).toUpperCase()}`;
    const shareToken = crypto.randomBytes(18).toString("base64url");
    const dueDate = new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10);

    try {
      const { data: existingInv } = await db
        .from("invoices")
        .select("id")
        .ilike("notes", `%[RETAINER:${cycleTag}]%`)
        .limit(1)
        .maybeSingle();

      if (!existingInv) {
        const { data: created, error } = await db
          .from("invoices")
          .insert({
            number: invoiceNumber,
            client_id: r.clientId ?? null,
            client_name: r.clientName,
            client_email: r.clientEmail,
            currency: r.currency,
            items: [{ name: `${r.service} (${r.cycle} retainer)`, hours: 1, price: r.amount }],
            subtotal: r.amount,
            tax: 0,
            total: r.amount,
            amount_paid: 0,
            status: "sent",
            due_date: dueDate,
            share_token: shareToken,
            notes: `Recurring ${r.cycle} retainer invoice for ${r.service}. [RETAINER:${cycleTag}]`,
          })
          .select("*")
          .single();

        if (error) {
          errors.push(`${r.clientName}: ${error.message}`);
          continue;
        }

        if (r.autoSendEmail && r.clientEmail && created) {
          const url = `${baseOrigin}/invoice/${encodeURIComponent(shareToken)}`;
          const emailMsg = buildInvoiceShareEmailMessages({
            invoice: {
              id: String(created.id),
              number: invoiceNumber,
              client_name: r.clientName,
              client_email: r.clientEmail,
              total: r.amount,
              amount_paid: 0,
              currency: r.currency,
              due_date: dueDate,
              share_token: shareToken,
            },
            invoiceUrl: url,
          });
          void sendUnifiedEmail({
            to: r.clientEmail,
            subject: emailMsg.subject,
            text: emailMsg.text,
            html: emailMsg.html,
            eventType: "retainer_invoice_sent",
            clientId: r.clientId ?? null,
          }).catch(() => {});
        }
        generated += 1;
      } else {
        skipped += 1;
      }

      r.lastInvoicedAt = new Date().toISOString();
      r.lastInvoiceNumber = invoiceNumber;
      r.nextBillingDate = advanceBillingDate(r.nextBillingDate, r.cycle);
      changed = true;
    } catch (err) {
      errors.push(`${r.clientName}: ${err instanceof Error ? err.message : "Failed"}`);
    }
  }

  if (changed) {
    await saveRetainers(retainers);
  }

  if (generated > 0) {
    void sendPushToRole({
      roles: ["admin"],
      kind: "invoice_paid",
      title: `${generated} Retainer invoice${generated === 1 ? "" : "s"} issued`,
      body: "Recurring retainer invoices were automatically generated and emailed.",
      url: "/admin/invoices",
      tag: `retainers-${todayIso}`,
    }).catch(() => {});
  }

  return { ok: true, generated, skipped, errors };
}

/* ─────────────────────────────────────────────────────────────
 * 3. PROJECT PROFIT TRACKER
 * ───────────────────────────────────────────────────────────── */

export async function loadProjectCostsMap(): Promise<Record<string, ProjectCostRecord>> {
  const map = await readVaultJson<Record<string, ProjectCostRecord>>(PROJECT_COSTS_KEY, {});
  return map && typeof map === "object" ? map : {};
}

export async function upsertProjectCost(params: {
  projectId: string;
  teamCost: number;
  toolCost: number;
  otherCost: number;
  currency: string;
  notes?: string;
  userId: string;
}) {
  const map = await loadProjectCostsMap();
  map[params.projectId] = {
    projectId: params.projectId,
    teamCost: Math.max(0, Number(params.teamCost || 0)),
    toolCost: Math.max(0, Number(params.toolCost || 0)),
    otherCost: Math.max(0, Number(params.otherCost || 0)),
    currency: (params.currency || "USD").toUpperCase(),
    ...(params.notes?.trim() ? { notes: params.notes.trim().slice(0, 240) } : {}),
    updatedAt: new Date().toISOString(),
  };
  const ok = await writeVaultJson({
    key: PROJECT_COSTS_KEY,
    label: "Project Team & Tool Cost Ledger",
    value: map,
    hint: `${Object.keys(map).length} projects tracked`,
    userId: params.userId,
  });
  return ok ? { ok: true as const, cost: map[params.projectId] } : { ok: false as const, error: "Could not save project cost." };
}

export async function loadGrowthOpsSnapshot() {
  const [referrals, retainers, costsMap] = await Promise.all([
    loadReferralStore(),
    loadRetainers(),
    loadProjectCostsMap(),
  ]);
  const retainerSummary = computeRetainerSummary(retainers);

  const db = await getAdminDb();
  let projectRows: Array<{
    id: string;
    title: string;
    status: string;
    clientId: string | null;
    budgetUsd: number;
    paidRevenue: number;
    teamCost: number;
    toolCost: number;
    otherCost: number;
    totalCost: number;
    netProfit: number;
    marginPct: number;
    health: "profitable" | "break_even" | "loss";
    currency: string;
    notes?: string;
  }> = [];

  const leadScoreSummary = { hot: 0, warm: 0, cold: 0, total: 0 };
  let clientsList: Array<{ id: string; name: string; email: string }> = [];

  if (db) {
    const [projRes, invRes, leadRes, clientRes] = await Promise.all([
      db.from("projects").select("id, title, status, client_id, budget_usd, budget").order("created_at", { ascending: false }).limit(100),
      db.from("invoices").select("client_id, total, amount_paid, currency, status").limit(500),
      db.from("leads").select("id, email, phone, company, source, stage, value_usd, notes").limit(500),
      db.from("portal_clients").select("id, name, email").order("name", { ascending: true }).limit(200),
    ]);

    const revenueByClient = new Map<string, number>();
    if (Array.isArray(invRes.data)) {
      for (const inv of invRes.data) {
        if (!inv.client_id) continue;
        const paid = Number(inv.amount_paid || 0);
        if (paid <= 0) continue;
        const cur = String(inv.currency || "USD").toUpperCase();
        const usdFactor = cur === "GBP" ? 1.28 : cur === "EUR" ? 1.09 : cur === "PKR" ? 1 / 280 : cur === "AED" ? 1 / 3.67 : 1;
        revenueByClient.set(
          String(inv.client_id),
          (revenueByClient.get(String(inv.client_id)) || 0) + paid * usdFactor,
        );
      }
    }

    if (Array.isArray(projRes.data)) {
      const clientProjectCounts = new Map<string, number>();
      for (const p of projRes.data) {
        if (p.client_id) {
          clientProjectCounts.set(String(p.client_id), (clientProjectCounts.get(String(p.client_id)) || 0) + 1);
        }
      }
      projectRows = projRes.data.map((p: Record<string, unknown>) => {
        const id = String(p["id"]);
        const clientId = p["client_id"] ? String(p["client_id"]) : null;
        const budgetUsd = Number(p["budget_usd"] || p["budget"] || 0);
        const clientSharedRevenue =
          clientId && revenueByClient.has(clientId)
            ? (revenueByClient.get(clientId) || 0) / Math.max(1, clientProjectCounts.get(clientId) || 1)
            : 0;
        const effectiveRevenue = Number((clientSharedRevenue > 0 ? clientSharedRevenue : budgetUsd).toFixed(2));
        const savedCost = costsMap[id];
        const calc = computeProjectProfit({
          revenue: effectiveRevenue,
          teamCost: savedCost?.teamCost ?? 0,
          toolCost: savedCost?.toolCost ?? 0,
          otherCost: savedCost?.otherCost ?? 0,
        });
        return {
          id,
          title: String(p["title"] || "Project"),
          status: String(p["status"] || "active"),
          clientId,
          budgetUsd,
          paidRevenue: Number(clientSharedRevenue.toFixed(2)),
          teamCost: savedCost?.teamCost ?? 0,
          toolCost: savedCost?.toolCost ?? 0,
          otherCost: savedCost?.otherCost ?? 0,
          totalCost: calc.totalCost,
          netProfit: calc.netProfit,
          marginPct: calc.marginPct,
          health: calc.health,
          currency: savedCost?.currency || "USD",
          ...(savedCost?.notes ? { notes: savedCost.notes } : {}),
        };
      });
    }

    if (Array.isArray(leadRes.data)) {
      for (const l of leadRes.data) {
        const s = calculateLeadScore({
          email: l.email ? String(l.email) : "",
          phone: l.phone ? String(l.phone) : "",
          company: l.company ? String(l.company) : "",
          source: l.source ? String(l.source) : "",
          stage: l.stage ? String(l.stage) : "",
          valueUsd: Number(l.value_usd || 0),
          notes: l.notes ? String(l.notes) : "",
        });
        leadScoreSummary[s.temperature] += 1;
        leadScoreSummary.total += 1;
      }
    }

    if (Array.isArray(clientRes.data)) {
      clientsList = clientRes.data.map((c: Record<string, unknown>) => ({
        id: String(c["id"]),
        name: String(c["name"] || "Client"),
        email: String(c["email"] || ""),
      }));
    }
  }

  return {
    referrals,
    retainers,
    retainerSummary,
    projects: projectRows,
    leadScoreSummary,
    clients: clientsList,
  };
}
