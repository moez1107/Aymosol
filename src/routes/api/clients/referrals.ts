import { createFileRoute } from "@tanstack/react-router";
import { authorizePushBearer, resolveUserPushRole } from "@/lib/web-push.server";
import { getOrCreateClientReferralProfile } from "@/lib/growth-ops.server";

export const Route = createFileRoute("/api/clients/referrals")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await authorizePushBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        const resolved = await resolveUserPushRole({
          userId: auth.userId,
          email: auth.email,
          requestedRole: "client",
        });

        if (!resolved || (resolved.role !== "client" && resolved.role !== "admin")) {
          return Response.json(
            { ok: false, error: "Client portal access required." },
            { status: 403 },
          );
        }

        const url = new URL(request.url);
        const clientId = resolved.clientId || auth.userId;
        const clientName = url.searchParams.get("name")?.trim() || auth.email.split("@")[0] || "Partner";
        const proto = request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
        const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host;

        const profile = await getOrCreateClientReferralProfile({
          clientId,
          clientName,
          clientEmail: auth.email,
          origin: `${proto}://${host}`,
        });

        return Response.json(
          { ok: true, ...profile },
          { headers: { "cache-control": "no-store" } },
        );
      },
    },
  },
});
