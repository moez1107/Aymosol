import { createFileRoute } from "@tanstack/react-router";
import { buildCitySeoHead, CityServiceLanding } from "@/components/seo/CityServiceLanding";
import { CITY_SEO_PAGES } from "@/lib/city-seo-pages";

const page = CITY_SEO_PAGES["custom-crm-development-pakistan"];

export const Route = createFileRoute("/custom-crm-development-pakistan")({
  head: () => buildCitySeoHead(page),
  component: () => <CityServiceLanding page={page} />,
});
