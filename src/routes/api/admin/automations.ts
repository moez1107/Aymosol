import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authorizeAdminBearer } from "@/lib/backup.server";
import {
  loadAttributionAndDigestData,
  loadDripConfig,
  runLeadDripSequence,
  saveDripConfig,
  sendExecutiveDigest,
} from "@/lib/automations-engine.server";

const StepSchema = z.object({
  enabled: z.boolean(),
  delayHours: z.number().int().min(1).max(2160),
  emailEnabled: z.boolean(),
  whatsappEnabled: z.boolean(),
  subject: z.string().trim().min(2).max(180),
  emailBody: z.string().trim().min(5).max(3000),
  whatsappBody: z.string().trim().min(5).max(1200),
});

const PostSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save_config"),
    config: z.object({
      enabled: z.boolean(),
      day2: StepSchema,
      day7: StepSchema,
      digestEnabled: z.boolean(),
      digestFrequency: z.enum(["daily", "weekly", "both"]),
      digestEmailEnabled: z.boolean(),
      digestWhatsappEnabled: z.boolean(),
    }),
  }),
  z.object({
    action: z.literal("run_drip"),
    dryRun: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("send_digest"),
    period: z.enum(["daily", "weekly"]),
  }),
]);

export const Route = createFileRoute("/api/admin/automations")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        const url = new URL(request.url);
        const period = url.searchParams.get("period") === "weekly" ? "weekly" : "daily";

        const [cfg, analytics, preview] = await Promise.all([
          loadDripConfig(),
          loadAttributionAndDigestData(period),
          runLeadDripSequence({ dryRun: true }),
        ]);

        return Response.json(
          {
            ok: true,
            dbReady: cfg.dbReady && analytics.dbReady,
            dbError: cfg.dbError || analytics.dbError,
            config: cfg.config,
            attribution: analytics.attribution,
            digest: analytics.digest,
            dripPreview: preview,
          },
          { status: 200, headers: { "cache-control": "no-store" } },
        );
      },

      POST: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
        }

        const parsed = PostSchema.safeParse(body);
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: parsed.error.issues[0]?.message || "Invalid request payload" },
            { status: 400 },
          );
        }

        if (parsed.data.action === "save_config") {
          const saved = await saveDripConfig(parsed.data.config, auth.userId);
          return Response.json(saved, { status: saved.ok ? 200 : 500 });
        }

        if (parsed.data.action === "run_drip") {
          const result = await runLeadDripSequence({
            dryRun: Boolean(parsed.data.dryRun),
            force: true,
          });
          return Response.json(result, { status: result.ok ? 200 : 500 });
        }

        const digestRes = await sendExecutiveDigest(parsed.data.period, { force: true });
        return Response.json(digestRes, { status: digestRes.ok ? 200 : 500 });
      },
    },
  },
});
