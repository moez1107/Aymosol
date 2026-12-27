import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { createShareableBrief } from "@/lib/briefs.server";

const CreateBriefSchema = z.object({
  kind: z.enum(["audit", "compare", "scope"]),
  title: z.string().trim().min(3).max(140),
  preparedFor: z.string().trim().max(100).optional(),
  summary: z.string().trim().min(3).max(400),
  payload: z.record(z.string(), z.unknown()),
});

export const Route = createFileRoute("/api/briefs/")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const contentLen = Number(request.headers.get("content-length") || "0");
        if (contentLen > 120_000) {
          return Response.json(
            { ok: false, error: "Brief payload too large." },
            { status: 413 },
          );
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
        }

        const parsed = CreateBriefSchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: parsed.error.issues[0]?.message || "Invalid brief request." },
            { status: 400 },
          );
        }

        const serialized = JSON.stringify(parsed.data.payload);
        if (serialized.length > 90_000) {
          return Response.json({ ok: false, error: "Payload exceeds limit." }, { status: 413 });
        }

        const brief = await createShareableBrief({
          kind: parsed.data.kind,
          title: parsed.data.title,
          preparedFor: parsed.data.preparedFor || "Executive Review",
          summary: parsed.data.summary,
          payload: parsed.data.payload,
        });

        const url = new URL(request.url);
        const proto = request.headers.get("x-forwarded-proto") || url.protocol.replace(":", "");
        const host = request.headers.get("x-forwarded-host") || request.headers.get("host") || url.host;

        return Response.json(
          {
            ok: true,
            id: brief.id,
            sharePath: `/brief/${brief.id}`,
            shareUrl: `${proto}://${host}/brief/${brief.id}`,
          },
          { status: 201, headers: { "cache-control": "no-store" } },
        );
      },
    },
  },
});
