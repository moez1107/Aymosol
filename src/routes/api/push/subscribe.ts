import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  detectDeviceLabel,
  normalizePushSubscriptionInput,
} from "@/lib/push-helpers";
import {
  authorizePushBearer,
  getSubscriptionCountForUser,
  registerPushSubscription,
  resolveUserPushRole,
  unregisterPushSubscription,
} from "@/lib/web-push.server";

const SubscribeSchema = z.object({
  subscription: z.object({
    endpoint: z.string().min(16).max(2048),
    expirationTime: z.number().nullable().optional(),
    keys: z.object({
      p256dh: z.string().min(20).max(256),
      auth: z.string().min(8).max(128),
    }),
  }),
  role: z.enum(["admin", "staff", "client"]).optional(),
});

const DeleteSchema = z.object({
  endpoint: z.string().min(16).max(2048),
});

export const Route = createFileRoute("/api/push/subscribe")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await authorizePushBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }
        const url = new URL(request.url);
        const roleParam = url.searchParams.get("role");
        const resolved = await resolveUserPushRole({
          userId: auth.userId,
          email: auth.email,
          requestedRole: roleParam,
        });
        if (!resolved) {
          return Response.json({ ok: true, activeDevices: 0, role: null });
        }
        const activeDevices = await getSubscriptionCountForUser(auth.userId, resolved.role);
        return Response.json(
          { ok: true, activeDevices, role: resolved.role },
          { headers: { "cache-control": "no-store" } },
        );
      },

      POST: async ({ request }) => {
        const auth = await authorizePushBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
        }

        const parsed = SubscribeSchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: "Invalid push subscription payload." },
            { status: 400 },
          );
        }

        const normalized = normalizePushSubscriptionInput(parsed.data.subscription);
        if (!normalized) {
          return Response.json(
            { ok: false, error: "Subscription endpoint must be a valid HTTPS push URL." },
            { status: 400 },
          );
        }

        const resolved = await resolveUserPushRole({
          userId: auth.userId,
          email: auth.email,
          requestedRole: parsed.data.role ?? null,
        });
        if (!resolved) {
          return Response.json(
            { ok: false, error: "No portal role is linked to this account." },
            { status: 403 },
          );
        }

        const label = detectDeviceLabel(request.headers.get("user-agent"));
        const res = await registerPushSubscription({
          subscription: normalized,
          role: resolved.role,
          userId: auth.userId,
          email: auth.email,
          label,
        });

        if (!res.ok) {
          return Response.json({ ok: false, error: res.error || "Could not subscribe." }, { status: 500 });
        }

        return Response.json({
          ok: true,
          role: resolved.role,
          deviceLabel: label,
          totalDevices: res.count,
        });
      },

      DELETE: async ({ request }) => {
        const auth = await authorizePushBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }
        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
        }
        const parsed = DeleteSchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json({ ok: false, error: "Invalid endpoint." }, { status: 400 });
        }
        const res = await unregisterPushSubscription({
          endpoint: parsed.data.endpoint,
          userId: auth.userId,
        });
        return Response.json(res, { status: res.ok ? 200 : 403 });
      },
    },
  },
});
