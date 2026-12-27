import { createFileRoute } from "@tanstack/react-router";
import {
  getSupabaseServerConfigIssue,
  isSupabaseServerReady,
} from "@/integrations/supabase/server-env";

interface OpsProofSnapshot {
  ok: true;
  updatedAt: string;
  hqLabel: string;
  marketsServed: string[];
  responseSlaHours: number;
  activeProjectsCount: number;
  publishedCaseStudiesCount: number;
  totalCapabilitiesCount: number;
  monthlyCapacityTotal: number;
  monthlySlotsOpen: number;
  source: "live_db" | "baseline";
}

let cachedSnapshot: { data: OpsProofSnapshot; expiresAt: number } | null = null;

export const Route = createFileRoute("/api/public/ops-proof")({
  server: {
    handlers: {
      GET: async () => {
        if (cachedSnapshot && Date.now() < cachedSnapshot.expiresAt) {
          return Response.json(cachedSnapshot.data, {
            headers: { "cache-control": "public, max-age=300" },
          });
        }

        let activeProjectsCount = 0;
        let publishedCaseStudiesCount = 0;
        let totalCapabilitiesCount = 15;
        let source: "live_db" | "baseline" = "baseline";

        if (isSupabaseServerReady() && !getSupabaseServerConfigIssue()) {
          try {
            const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
            const [projRes, csRes, svcRes] = await Promise.all([
              supabaseAdmin.from("projects").select("id", { count: "exact", head: true }),
              supabaseAdmin.from("case_studies").select("id", { count: "exact", head: true }),
              supabaseAdmin.from("services").select("id", { count: "exact", head: true }),
            ]);
            if (typeof projRes.count === "number") {
              activeProjectsCount = projRes.count;
              source = "live_db";
            }
            if (typeof csRes.count === "number") {
              publishedCaseStudiesCount = csRes.count;
            }
            if (typeof svcRes.count === "number" && svcRes.count > 0) {
              totalCapabilitiesCount = svcRes.count;
            }
          } catch {
            // Fall back safely to zero-PII baseline
          }
        }

        const monthlyCapacityTotal = 4;
        const monthlySlotsOpen = Math.max(1, monthlyCapacityTotal - Math.min(2, activeProjectsCount));

        const data: OpsProofSnapshot = {
          ok: true,
          updatedAt: new Date().toISOString(),
          hqLabel: "Pakistan Engineering HQ",
          marketsServed: ["Pakistan (PKR)", "United Kingdom (GBP)", "United States (USD)"],
          responseSlaHours: 4,
          activeProjectsCount,
          publishedCaseStudiesCount,
          totalCapabilitiesCount,
          monthlyCapacityTotal,
          monthlySlotsOpen,
          source,
        };

        cachedSnapshot = { data, expiresAt: Date.now() + 5 * 60_000 };

        return Response.json(data, {
          headers: { "cache-control": "public, max-age=300" },
        });
      },
    },
  },
});
