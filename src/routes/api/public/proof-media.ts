import { createFileRoute } from "@tanstack/react-router";
import { loadProofMediaConfig } from "@/lib/proof-media.server";

export const Route = createFileRoute("/api/public/proof-media")({
  server: {
    handlers: {
      GET: async () => {
        const cfg = await loadProofMediaConfig();
        // Public response only exposes enabled items with sanitized URLs
        return Response.json(
          {
            ok: true,
            updatedAt: cfg.updatedAt,
            googleBusinessProfileUrl: cfg.googleBusinessProfileUrl,
            googleReviewsEmbedUrl: cfg.googleReviewsEmbedUrl,
            googleReviewsNote: cfg.googleReviewsNote,
            founderIntro: cfg.founderIntro.enabled && cfg.founderIntro.videoUrl ? cfg.founderIntro : null,
            clientVideos: cfg.clientVideos.filter((v) => v.enabled && v.videoUrl),
            beforeAfterProofs: cfg.beforeAfterProofs.filter((p) => p.enabled),
          },
          { headers: { "cache-control": "public, max-age=60, stale-while-revalidate=300" } },
        );
      },
    },
  },
});
