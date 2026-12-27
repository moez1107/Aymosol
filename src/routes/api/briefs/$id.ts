import { createFileRoute } from "@tanstack/react-router";
import { getShareableBriefById } from "@/lib/briefs.server";

export const Route = createFileRoute("/api/briefs/$id")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const brief = await getShareableBriefById(params.id);
        if (!brief) {
          return Response.json(
            { ok: false, error: "Brief not found or expired." },
            { status: 404, headers: { "cache-control": "no-store" } },
          );
        }
        return Response.json(
          { ok: true, brief },
          { headers: { "cache-control": "no-store" } },
        );
      },
    },
  },
});
