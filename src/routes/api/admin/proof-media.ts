import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authorizeAdminBearer } from "@/lib/backup.server";
import { loadProofMediaConfig, saveProofMediaConfig } from "@/lib/proof-media.server";
import type { ProofMediaConfig } from "@/lib/proof-media-helpers";

const FounderSchema = z.object({
  enabled: z.boolean(),
  title: z.string().max(160),
  speakerName: z.string().max(80),
  speakerRole: z.string().max(100),
  durationLabel: z.string().max(40),
  summary: z.string().max(420),
  videoUrl: z.string().max(600),
  posterUrl: z.string().max(600),
  ctaLabel: z.string().max(60),
  ctaHref: z.string().max(300),
});

const ClientVideoSchema = z.object({
  id: z.string().min(1).max(80),
  enabled: z.boolean(),
  clientName: z.string().max(80),
  companyName: z.string().max(100),
  location: z.string().max(80),
  serviceTag: z.string().max(60),
  quote: z.string().max(360),
  metricBadge: z.string().max(60),
  videoUrl: z.string().max(600),
  posterUrl: z.string().max(600),
  createdAt: z.string().max(60),
});

const BeforeAfterSchema = z.object({
  id: z.string().min(1).max(80),
  enabled: z.boolean(),
  title: z.string().max(140),
  clientIndustry: z.string().max(80),
  serviceTag: z.string().max(60),
  liveUrl: z.string().max(400),
  beforeLabel: z.string().max(40),
  beforeValue: z.string().max(60),
  afterLabel: z.string().max(40),
  afterValue: z.string().max(60),
  beforeImageUrl: z.string().max(600),
  afterImageUrl: z.string().max(600),
  summary: z.string().max(420),
  createdAt: z.string().max(60),
});

const ProofConfigSchema = z.object({
  updatedAt: z.string().optional(),
  googleBusinessProfileUrl: z.string().max(400),
  googleReviewsEmbedUrl: z.string().max(600),
  googleReviewsNote: z.string().max(240),
  founderIntro: FounderSchema,
  clientVideos: z.array(ClientVideoSchema).max(24),
  beforeAfterProofs: z.array(BeforeAfterSchema).max(24),
});

export const Route = createFileRoute("/api/admin/proof-media")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }
        const config = await loadProofMediaConfig();
        return Response.json({ ok: true, config }, { headers: { "cache-control": "no-store" } });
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

        const parsed = ProofConfigSchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: parsed.error.issues[0]?.message || "Invalid proof media payload." },
            { status: 400 },
          );
        }

        const res = await saveProofMediaConfig(parsed.data as ProofMediaConfig, auth.userId);
        return Response.json(res, { status: res.ok ? 200 : 500 });
      },
    },
  },
});
