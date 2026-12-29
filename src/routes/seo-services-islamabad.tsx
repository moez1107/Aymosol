import { createFileRoute } from "@tanstack/react-router";
import { buildCitySeoHead, CityServiceLanding } from "@/components/seo/CityServiceLanding";
import { CITY_SEO_PAGES } from "@/lib/city-seo-pages";

const page = CITY_SEO_PAGES["seo-services-islamabad"];

export const Route = createFileRoute("/seo-services-islamabad")({
  head: () => buildCitySeoHead(page),
  component: () => <CityServiceLanding page={page} />,
});
