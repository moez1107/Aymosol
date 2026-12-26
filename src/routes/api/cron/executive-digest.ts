import { createFileRoute } from "@tanstack/react-router";
import { verifyCronSecretHeader } from "@/lib/backup-crypto.server";
import { sendExecutiveDigest } from "@/lib/automations-engine.server";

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
  const paramPeriod = url.searchParams.get("period");

  // Auto-send both daily and weekly digest on Mondays (UTC day 1) when no explicit query param is provided
  const isMonday = new Date().getUTCDay() === 1;
  if (paramPeriod === "daily" || paramPeriod === "weekly") {
    const result = await sendExecutiveDigest(paramPeriod);
    return Response.json(result, {
      status: result.ok ? 200 : 500,
      headers: { "cache-control": "no-store" },
    });
  }

  const daily = await sendExecutiveDigest("daily");
  const weekly = isMonday ? await sendExecutiveDigest("weekly") : null;
  const ok = daily.ok && (!weekly || weekly.ok);

  return Response.json(
    { ok, daily, weekly },
    { status: ok ? 200 : 500, headers: { "cache-control": "no-store" } },
  );
}

export const Route = createFileRoute("/api/cron/executive-digest")({
  server: {
    handlers: {
      GET: async ({ request }) => handleCron(request),
      POST: async ({ request }) => handleCron(request),
    },
  },
});
