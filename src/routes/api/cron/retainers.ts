import { createFileRoute } from "@tanstack/react-router";
import { verifyCronSecretHeader } from "@/lib/backup-crypto.server";
import { runDueRetainerInvoices } from "@/lib/growth-ops.server";

async function handleCron(request: Request): Promise<Response> {
  const allowed = verifyCronSecretHeader(request.headers.get("authorization"), [
    process.env["CRON_SECRET"],
    process.env["LOVABLE_CRON_SECRET"],
    process.env["LOVABLE_CRON_SECRET_PREVIOUS"],
  ]);
  if (!allowed) {
    return Response.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }
  const result = await runDueRetainerInvoices("https://www.aymo.digital");
  return Response.json(result, {
    status: result.ok ? 200 : 500,
    headers: { "cache-control": "no-store" },
  });
}

export const Route = createFileRoute("/api/cron/retainers")({
  server: {
    handlers: {
      GET: ({ request }) => handleCron(request),
      POST: ({ request }) => handleCron(request),
    },
  },
});
