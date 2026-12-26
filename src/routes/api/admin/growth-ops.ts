import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authorizeAdminBearer } from "@/lib/backup.server";
import {
  createRetainer,
  deleteRetainer,
  loadGrowthOpsSnapshot,
  markReferralCommissionPaid,
  runDueRetainerInvoices,
  updateReferralDefaultRate,
  updateRetainerStatus,
  upsertProjectCost,
} from "@/lib/growth-ops.server";

const PostSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("create_retainer"),
    clientId: z.string().nullable().optional(),
    clientName: z.string().trim().min(2).max(120),
    clientEmail: z.string().trim().email().max(180),
    service: z.string().trim().min(2).max(140),
    amount: z.coerce.number().positive().max(1_000_000),
    currency: z.enum(["USD", "GBP", "EUR", "PKR", "AED"]).default("USD"),
    cycle: z.enum(["monthly", "quarterly", "yearly"]).default("monthly"),
    nextBillingDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    autoSendEmail: z.boolean().default(true),
  }),
  z.object({
    action: z.literal("set_retainer_status"),
    id: z.string().min(4).max(64),
    status: z.enum(["active", "paused", "cancelled"]),
  }),
  z.object({
    action: z.literal("delete_retainer"),
    id: z.string().min(4).max(64),
  }),
  z.object({
    action: z.literal("run_due_retainers"),
  }),
  z.object({
    action: z.literal("save_project_cost"),
    projectId: z.string().min(4).max(80),
    teamCost: z.coerce.number().min(0).max(10_000_000),
    toolCost: z.coerce.number().min(0).max(10_000_000),
    otherCost: z.coerce.number().min(0).max(10_000_000),
    currency: z.string().trim().min(3).max(6).default("USD"),
    notes: z.string().trim().max(240).optional(),
  }),
  z.object({
    action: z.literal("mark_commission_paid"),
    commissionId: z.string().min(4).max(64),
  }),
  z.object({
    action: z.literal("update_referral_settings"),
    defaultRatePct: z.coerce.number().min(1).max(50),
    enabled: z.boolean(),
  }),
]);

export const Route = createFileRoute("/api/admin/growth-ops")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }
        const snapshot = await loadGrowthOpsSnapshot();
        return Response.json(
          { ok: true, ...snapshot },
          { headers: { "cache-control": "no-store" } },
        );
      },

      POST: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
        }

        const parsed = PostSchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: parsed.error.issues[0]?.message || "Invalid request." },
            { status: 400 },
          );
        }

        const d = parsed.data;
        if (d.action === "create_retainer") {
          const res = await createRetainer({
            clientId: d.clientId ?? null,
            clientName: d.clientName,
            clientEmail: d.clientEmail,
            service: d.service,
            amount: d.amount,
            currency: d.currency,
            cycle: d.cycle,
            nextBillingDate: d.nextBillingDate,
            autoSendEmail: d.autoSendEmail,
            userId: auth.userId,
          });
          return Response.json(res, { status: res.ok ? 200 : 500 });
        }
        if (d.action === "set_retainer_status") {
          const res = await updateRetainerStatus(d.id, d.status, auth.userId);
          return Response.json(res, { status: res.ok ? 200 : 400 });
        }
        if (d.action === "delete_retainer") {
          const res = await deleteRetainer(d.id, auth.userId);
          return Response.json(res, { status: res.ok ? 200 : 400 });
        }
        if (d.action === "run_due_retainers") {
          const url = new URL(request.url);
          const proto = request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
          const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host;
          const res = await runDueRetainerInvoices(`${proto}://${host}`);
          return Response.json(res, { status: res.ok ? 200 : 500 });
        }
        if (d.action === "save_project_cost") {
          const res = await upsertProjectCost({
            projectId: d.projectId,
            teamCost: d.teamCost,
            toolCost: d.toolCost,
            otherCost: d.otherCost,
            currency: d.currency,
            ...(d.notes ? { notes: d.notes } : {}),
            userId: auth.userId,
          });
          return Response.json(res, { status: res.ok ? 200 : 500 });
        }
        if (d.action === "mark_commission_paid") {
          const res = await markReferralCommissionPaid(d.commissionId, auth.userId);
          return Response.json(res, { status: res.ok ? 200 : 400 });
        }

        const res = await updateReferralDefaultRate(d.defaultRatePct, d.enabled, auth.userId);
        return Response.json(res, { status: res.ok ? 200 : 500 });
      },
    },
  },
});
