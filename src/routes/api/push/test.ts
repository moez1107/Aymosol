import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  authorizePushBearer,
  resolveUserPushRole,
  sendPushToRole,
} from "@/lib/web-push.server";

const TestSchema = z
  .object({
    role: z.enum(["admin", "staff", "client"]).optional(),
  })
  .optional();

export const Route = createFileRoute("/api/push/test")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await authorizePushBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        let body: unknown = {};
        try {
          const text = await request.text();
          body = text ? JSON.parse(text) : {};
        } catch {
          body = {};
        }
        const parsed = TestSchema.safeParse(body);
        const requestedRole = parsed.success ? parsed.data?.role : undefined;

        const resolved = await resolveUserPushRole({
          userId: auth.userId,
          email: auth.email,
          requestedRole: requestedRole ?? null,
        });
        if (!resolved) {
          return Response.json(
            { ok: false, error: "No portal role is linked to this account." },
            { status: 403 },
          );
        }

        const targetUrl =
          resolved.role === "admin"
            ? "/admin"
            : resolved.role === "staff"
              ? "/staff/dashboard"
              : "/clients/dashboard";

        const result = await sendPushToRole({
          roles: [resolved.role],
          userId: auth.userId,
          kind: "test",
          title: `Aymo ${resolved.role.toUpperCase()} Alerts Active`,
          body: "Native lock-screen push notifications are working on this device!",
          url: targetUrl,
          tag: `aymo-test-${resolved.role}`,
        });

        return Response.json({ ok: true, role: resolved.role, ...result });
      },
    },
  },
});
