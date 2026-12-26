import { createFileRoute } from "@tanstack/react-router";
import { verifyCronSecretHeader } from "@/lib/backup-crypto.server";
import { runLeadDripSequence } from "@/lib/automations-engine.server";

async function handleCron(request: Request): Promise<Response> {
  const allowed = verifyCronSecretHeader(request.headers.get("authorization"), [
    process.env["CRON_SECRET"],
    process.env["LOVABLE_CRON_SECRET"],
    process.env["LOVABLE_CRON_SECRET_PREVIOUS"],
  ]);

  if (!allowed) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const dryRun = url.searchParams.get("dryRun") === "1";
  const result = await runLeadDripSequence({ dryRun });
  return Response.json(result, {
    status: result.ok ? 200 : 500,
    headers: { "cache-control": "no-store" },
  });
}

export const Route = createFileRoute("/api/cron/lead-drip")({
  server: {
    handlers: {
      GET: async ({ request }) => handleCron(request),
      POST: async ({ request }) => handleCron(request),
    },
  },
});
