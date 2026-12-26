import { createFileRoute } from "@tanstack/react-router";
import { getOrCreateVapidKeys } from "@/lib/web-push.server";

export const Route = createFileRoute("/api/push/public-key")({
  server: {
    handlers: {
      GET: async () => {
        const vapid = await getOrCreateVapidKeys();
        if (!vapid) {
          return Response.json(
            { ok: false, error: "Push notifications are not configured on this server yet." },
            { status: 503, headers: { "cache-control": "no-store" } },
          );
        }
        return Response.json(
          { ok: true, publicKey: vapid.publicKey },
          { headers: { "cache-control": "no-store" } },
        );
      },
    },
  },
});
