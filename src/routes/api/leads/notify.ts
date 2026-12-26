import crypto from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { triggerInboundLeadNotification } from "@/lib/integrations.server";

const LeadNotifySchema = z.object({
  source: z.enum(["contact", "booking", "quote", "consultation_widget", "custom_quote_modal"]),
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(180),
  phone: z.string().trim().max(40).optional(),
  company: z.string().trim().max(140).optional(),
  service: z.string().trim().max(160).optional(),
  budget: z.string().trim().max(100).optional(),
  timeline: z.string().trim().max(100).optional(),
  details: z.string().trim().max(3000).optional(),
  attribution: z
    .object({
      utm_source: z.string().trim().max(80).optional(),
      utm_medium: z.string().trim().max(80).optional(),
      utm_campaign: z.string().trim().max(120).optional(),
      utm_term: z.string().trim().max(100).optional(),
      utm_content: z.string().trim().max(100).optional(),
      fbclid: z.string().trim().max(160).optional(),
      gclid: z.string().trim().max(160).optional(),
      landing_page: z.string().trim().max(180).optional(),
      referrer: z.string().trim().max(180).optional(),
      captured_at: z.string().trim().max(40).optional(),
    })
    .optional(),
});

const RATE_WINDOW_MS = 60_000;
const RATE_MAX_PER_KEY = 5;
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRate(key: string): boolean {
  const now = Date.now();
  const bucket = rateBuckets.get(key);
  if (!bucket || now > bucket.resetAt) {
    if (rateBuckets.size > 5000) rateBuckets.clear();
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return true;
  }
  if (bucket.count >= RATE_MAX_PER_KEY) return false;
  bucket.count += 1;
  return true;
}

function hashClientKey(request: Request, email: string): string {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  return crypto.createHash("sha256").update(`${ip}:${email.toLowerCase()}`).digest("hex").slice(0, 16);
}

export const Route = createFileRoute("/api/leads/notify")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const raw = await request.text();
          if (!raw || raw.length > 16_000) {
            return Response.json({ ok: false, error: "Invalid payload size" }, { status: 400 });
          }

          let body: unknown;
          try {
            body = JSON.parse(raw);
          } catch {
            return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
          }

          const parsed = LeadNotifySchema.safeParse(body);
          if (!parsed.success) {
            return Response.json({ ok: false, error: "Invalid lead payload" }, { status: 400 });
          }

          const ipOnly = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
          const ipHash = crypto.createHash("sha256").update(ipOnly).digest("hex").slice(0, 12);
          if (!checkRate(`ip:${ipHash}`) || !checkRate(`lead:${hashClientKey(request, parsed.data.email)}`)) {
            return Response.json({ ok: false, error: "Too many requests" }, { status: 429 });
          }

          const results = await triggerInboundLeadNotification(parsed.data);
          return Response.json(
            { ok: true, results },
            { status: 200, headers: { "cache-control": "no-store" } },
          );
        } catch {
          return Response.json({ ok: false, error: "Notification failed" }, { status: 500 });
        }
      },
    },
  },
});
