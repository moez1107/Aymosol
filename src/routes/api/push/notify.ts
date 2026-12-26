import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import {
  authorizePushBearer,
  resolveUserPushRole,
  sendPushToRole,
} from "@/lib/web-push.server";

const NotifySchema = z.object({
  event: z.enum(["chat_message"]),
  preview: z.string().trim().min(1).max(160),
  clientName: z.string().trim().max(80).optional(),
  clientEmail: z.string().trim().email().optional(),
});

export const Route = createFileRoute("/api/push/notify")({
  server: {
    handlers: {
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

        const parsed = NotifySchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json({ ok: false, error: "Invalid notification payload." }, { status: 400 });
        }

        const resolved = await resolveUserPushRole({
          userId: auth.userId,
          email: auth.email,
        });
        if (!resolved) {
          return Response.json({ ok: false, error: "Unauthorized role." }, { status: 403 });
        }

        if (resolved.role === "client") {
          // Client sent a message -> alert Admin & Staff
          const sender = parsed.data.clientName || auth.email;
          const result = await sendPushToRole({
            roles: ["admin", "staff"],
            kind: "chat_message",
            title: `New message from ${sender}`,
            body: parsed.data.preview,
            url: "/admin/clients",
            tag: `chat-${auth.userId}`,
          });
          return Response.json({ ok: true, ...result });
        }

        // Admin/Staff sent a message -> alert the specific Client when email provided
        if (parsed.data.clientEmail) {
          const result = await sendPushToRole({
            roles: ["client"],
            email: parsed.data.clientEmail,
            kind: "chat_message",
            title: "New message from Aymo Digital",
            body: parsed.data.preview,
            url: "/clients/chat",
            tag: "chat-delivery-desk",
          });
          return Response.json({ ok: true, ...result });
        }

        return Response.json({ ok: true, sent: 0, failed: 0, pruned: 0 });
      },
    },
  },
});
