import { createFileRoute } from "@tanstack/react-router";
import { getFullPublicUrlInventory, toSitemapIsoDate } from "@/lib/seo-inventory";

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

async function fetchVerifiedLocationsForSitemap() {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/legacy-client.server");
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { data, error } = await (supabaseAdmin.from as any)("business_locations")
      .select("slug,name,description,city,verified_address")
      .eq("verification_status", "verified")
      .eq("is_active", true);
    if (error || !Array.isArray(data)) return [];
    return (data as { slug: string; name: string; description?: string; city?: string; verified_address?: string }[]).filter(
      (loc) => Boolean(loc.verified_address?.trim()),
    );
  } catch {
    return [];
  }
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const verifiedLocations = await fetchVerifiedLocationsForSitemap();
        const seen = new Set<string>();
        const inventory = getFullPublicUrlInventory(verifiedLocations).filter((item) => {
          if (!item.indexable || !item.includeInSitemap) return false;
          if (/^\/(admin|clients|staff|portal|manager|auth|api|dev-auth|gd-auth|pm-auth|seo-auth|smm-auth)(?:\/|$)/i.test(item.url)) {
            return false;
          }
          if (seen.has(item.canonical)) return false;
          seen.add(item.canonical);
          return true;
        });

        const body = [
          '<?xml version="1.0" encoding="UTF-8"?>',
          '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
          ...inventory.map(
            (item) =>
              `  <url>\n` +
              `    <loc>${escapeXml(item.canonical)}</loc>\n` +
              `    <lastmod>${escapeXml(toSitemapIsoDate(item.lastModified))}</lastmod>\n` +
              `    <changefreq>${item.changefreq}</changefreq>\n` +
              `    <priority>${item.priority.toFixed(1)}</priority>\n` +
              `  </url>`,
          ),
          "</urlset>",
        ].join("\n");

        return new Response(body, {
          status: 200,
          headers: {
            "Content-Type": "application/xml; charset=utf-8",
            "Cache-Control": "public, max-age=3600, must-revalidate",
            "X-Content-Type-Options": "nosniff",
          },
        });
      },
    },
  },
});
