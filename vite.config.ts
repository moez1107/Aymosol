// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

const isVercel = Boolean(process.env["VERCEL"] || process.env["NITRO_PRESET"] === "vercel");

export default defineConfig({
  nitro: {
    preset: isVercel ? "vercel" : "node-server",
    ...({ traceDeps: ["@simplewebauthn/server", "@peculiar/x509", "tsyringe", "reflect-metadata", "web-push"] } as object),
  },
  vite: {
    optimizeDeps: {
      exclude: ["@simplewebauthn/server", "@peculiar/x509", "tsyringe", "reflect-metadata", "web-push"],
    },
    ssr: {
      external: ["@simplewebauthn/server", "@peculiar/x509", "tsyringe", "reflect-metadata", "web-push"],
    },
    environments: {
      client: {
        build: {
          chunkSizeWarningLimit: 900,
          rolldownOptions: {
            output: {
              manualChunks(id: string) {
                if (!id.includes("node_modules")) return undefined;
                if (id.includes("/recharts/") || id.includes("/d3-") || id.includes("/victory-vendor/")) {
                  return "vendor-charts";
                }
                if (id.includes("/@supabase/")) return "vendor-supabase";
                if (id.includes("/@radix-ui/")) return "vendor-radix";
                if (id.includes("/lucide-react/")) return "vendor-icons";
                if (id.includes("/date-fns/")) return "vendor-dates";
                return undefined;
              },
            },
          },
        },
      },
    },
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
