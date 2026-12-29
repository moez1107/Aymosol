import { createFileRoute } from "@tanstack/react-router";
import { PremiumHome } from "@/components/premium-home";
import { JsonLd } from "@/components/seo/JsonLd";
import { fetchPublishedServices } from "@/lib/services-cms";
import { buildAbsoluteUrl, SITE_ORIGIN } from "@/lib/seo-inventory";
import { buildOrganizationSchema, buildWebSiteSchema } from "@/lib/schema-engine";
import { useSiteSettings } from "@/lib/site-settings";
import { useBrandSettings } from "@/lib/seo-store";
import heroImage from "@/assets/agency-hero.jpg";

export const Route = createFileRoute("/")({
  loader: async () => fetchPublishedServices(),
  head: () => ({
    meta: [
      { title: "Digital Marketing & Software Company in Islamabad | AYMO" },
      {
        name: "description",
        content:
          "Digital marketing, SEO, web & custom software agency in Islamabad helping businesses across Pakistan, UK & UAE grow leads, sales, and automation.",
      },
      { property: "og:title", content: "Digital Marketing & Software Company in Islamabad | AYMO" },
      {
        property: "og:description",
        content:
          "Digital marketing, SEO, web & custom software agency in Islamabad helping businesses across Pakistan, UK & UAE grow leads, sales, and automation.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: buildAbsoluteUrl("/") },
      { property: "og:image", content: buildAbsoluteUrl("/aymo-logo.png") },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [
      { rel: "canonical", href: buildAbsoluteUrl("/") },
      {
        rel: "preload",
        as: "image",
        href: heroImage,
        fetchPriority: "high",
      },
    ],
  }),
  component: HomeRoute,
});

function HomeRoute() {
  const loaderData = Route.useLoaderData();
  const { settings } = useSiteSettings();
  const { brand } = useBrandSettings();
  const socialProfiles = Array.from(
    new Set(
      [
        ...Object.values(brand.social_profiles ?? {}),
        ...Object.values(settings.social_links ?? {}),
      ]
        .map((u) => (typeof u === "string" ? u.trim() : ""))
        .filter((u) => /^https?:\/\//i.test(u)),
    ),
  );
  const org = buildOrganizationSchema({
    brandName: "AYMO",
    tagline: "Digital Marketing and Software Company in Islamabad",
    description:
      "Digital marketing, SEO, web development, and business automation partner in Islamabad serving Pakistan, UK & UAE.",
    logoUrl: "/aymo-logo.png",
    websiteUrl: SITE_ORIGIN,
    experience: "3 years",
    socialProfiles,
  });
  const site = buildWebSiteSchema("AYMO", SITE_ORIGIN);

  return (
    <>
      <JsonLd data={[org, site]} />
      <PremiumHome
        initialServices={loaderData.services}
        initialServicesLive={loaderData.isLive}
      />
    </>
  );
}
