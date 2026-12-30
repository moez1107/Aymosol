import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authorizeAdminBearer } from "@/lib/backup.server";
import type { LandingPageConfig } from "@/lib/landing-page-helpers";
import {
  loadRestaurantLandingConfig,
  resetRestaurantLandingConfig,
  saveRestaurantLandingConfig,
} from "@/lib/landing-page.server";

const CardItemSchema = z.object({
  id: z.string().min(1).max(80),
  tag: z.string().max(60).optional(),
  title: z.string().max(200),
  subtitle: z.string().max(200).optional(),
  description: z.string().max(1000),
  metric: z.string().max(80).optional(),
  bullets: z.array(z.string().max(200)).max(20).optional(),
  highlighted: z.boolean().optional(),
});

const ComparisonRowSchema = z.object({
  id: z.string().min(1).max(80),
  feature: z.string().max(200),
  others: z.string().max(200),
  ours: z.string().max(200),
});

const SectionSchema = z.object({
  id: z.string().min(1).max(80),
  type: z.enum([
    "hero",
    "stats",
    "pain_points",
    "modules_5in1",
    "comparison",
    "how_it_works",
    "pricing",
    "testimonials",
    "faq",
    "cta_form",
    "custom_banner",
  ]),
  visible: z.boolean(),
  tone: z.enum(["dark", "charcoal", "cream", "amber_tint"]),
  badge: z.string().max(120),
  heading: z.string().max(280),
  highlight: z.string().max(180),
  subheading: z.string().max(600),
  body: z.string().max(1200),
  imageUrl: z.string().max(400).optional(),
  videoUrl: z.string().max(400).optional(),
  primaryCtaLabel: z.string().max(80).optional(),
  primaryCtaHref: z.string().max(240).optional(),
  secondaryCtaLabel: z.string().max(80).optional(),
  secondaryCtaHref: z.string().max(240).optional(),
  items: z.array(CardItemSchema).max(24),
  comparisonRows: z.array(ComparisonRowSchema).max(24).optional(),
});

const GlobalSchema = z.object({
  brandName: z.string().min(1).max(80),
  brandTagline: z.string().max(140),
  announcementEnabled: z.boolean(),
  announcementText: z.string().max(240),
  accentHex: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Accent color must be a valid hex code like #D97706."),
  whatsappNumber: z.string().max(30),
  whatsappPrefill: z.string().max(300),
  headerCtaLabel: z.string().max(60),
  headerCtaHref: z.string().max(200),
  footerNote: z.string().max(400),
  footerAddress: z.string().max(200),
  footerPhone: z.string().max(50),
  footerEmail: z.string().max(140),
  footerCopyright: z.string().max(200),
  seoTitle: z.string().max(180),
  seoDescription: z.string().max(360),
});

const AdminLandingActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("save_config"),
    config: z.object({
      slug: z.literal("restaurants"),
      updatedAt: z.string().optional(),
      global: GlobalSchema,
      sections: z.array(SectionSchema).min(1).max(30),
    }),
  }),
  z.object({
    action: z.literal("reset_default"),
  }),
]);

export const Route = createFileRoute("/api/admin/landing-page")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }
        const config = await loadRestaurantLandingConfig();
        return Response.json(
          { ok: true, config },
          { headers: { "cache-control": "no-store" } },
        );
      },

      POST: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
        }

        const parsed = AdminLandingActionSchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json(
            { ok: false, error: parsed.error.issues[0]?.message || "Invalid landing page configuration." },
            { status: 400 },
          );
        }

        if (parsed.data.action === "reset_default") {
          const res = await resetRestaurantLandingConfig(auth.userId);
          return Response.json(res, { status: res.ok ? 200 : 500 });
        }

        const cfg = parsed.data.config as LandingPageConfig;
        const res = await saveRestaurantLandingConfig(cfg, auth.userId);
        return Response.json(res, { status: res.ok ? 200 : 500 });
      },
    },
  },
});
