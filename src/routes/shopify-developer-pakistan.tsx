import { createFileRoute } from "@tanstack/react-router";
import { buildCitySeoHead, CityServiceLanding } from "@/components/seo/CityServiceLanding";
import { CITY_SEO_PAGES } from "@/lib/city-seo-pages";

const page = CITY_SEO_PAGES["shopify-developer-pakistan"];

export const Route = createFileRoute("/shopify-developer-pakistan")({
  head: () => buildCitySeoHead(page),
  component: () => <CityServiceLanding page={page} />,
});
