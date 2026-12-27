import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { RestaurantLandingView } from "@/components/landing/RestaurantLandingView";
import {
  DEFAULT_RESTAURANT_LANDING_CONFIG,
  type LandingPageConfig,
} from "@/lib/landing-page-helpers";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";

export const Route = createFileRoute("/landing-page")({
  head: () => {
    const title = DEFAULT_RESTAURANT_LANDING_CONFIG.global.seoTitle;
    const description = DEFAULT_RESTAURANT_LANDING_CONFIG.global.seoDescription;
    const canonical = buildAbsoluteUrl("/landing-page");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
        { property: "og:image", content: buildAbsoluteUrl("/restaurant-os-hero.jpg") },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: RestaurantLandingPage,
});

function RestaurantLandingPage() {
  const [config, setConfig] = useState<LandingPageConfig>(DEFAULT_RESTAURANT_LANDING_CONFIG);

  useEffect(() => {
    let active = true;
    fetch("/api/landing-page")
      .then((r) => r.json())
      .then((json: { ok?: boolean; config?: LandingPageConfig }) => {
        if (active && json?.ok && json.config?.global && Array.isArray(json.config.sections)) {
          setConfig(json.config);
          if (json.config.global.seoTitle) {
            document.title = json.config.global.seoTitle;
          }
          if (json.config.global.seoDescription) {
            const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
            if (meta) meta.content = json.config.global.seoDescription;
          }
        }
      })
      .catch(() => {
        // Fallback default template already displayed for zero CLS
      });
    return () => {
      active = false;
    };
  }, []);

  return <RestaurantLandingView config={config} />;
}
