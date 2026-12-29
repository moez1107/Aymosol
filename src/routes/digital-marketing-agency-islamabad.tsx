import { createFileRoute } from "@tanstack/react-router";
import { buildCitySeoHead, CityServiceLanding } from "@/components/seo/CityServiceLanding";
import { CITY_SEO_PAGES } from "@/lib/city-seo-pages";

const page = CITY_SEO_PAGES["digital-marketing-agency-islamabad"];

export const Route = createFileRoute("/digital-marketing-agency-islamabad")({
  head: () => buildCitySeoHead(page),
  component: () => <CityServiceLanding page={page} />,
});
