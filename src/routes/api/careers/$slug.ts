import { createFileRoute } from "@tanstack/react-router";
import { loadOpenJobs } from "@/lib/careers.server";

export const Route = createFileRoute("/api/careers/$slug")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const slug = (params.slug || "").trim().toLowerCase();
        if (!slug) {
          return Response.json({ ok: false, error: "Invalid job link." }, { status: 400 });
        }
        const openJobs = await loadOpenJobs();
        const job =
          openJobs.find((j) => j.slug.toLowerCase() === slug) ??
          openJobs.find((j) => j.id.toLowerCase() === slug) ??
          null;

        if (!job) {
          return Response.json(
            { ok: false, error: "This position could not be found or is no longer open." },
            { status: 404, headers: { "cache-control": "no-store" } },
          );
        }

        const relatedJobs = openJobs.filter((j) => j.id !== job.id).slice(0, 3);
        return Response.json(
          { ok: true, job, relatedJobs },
          { headers: { "cache-control": "no-store" } },
        );
      },
    },
  },
});
