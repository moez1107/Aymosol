import { randomBytes } from "node:crypto";
import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { authorizeAdminBearer } from "@/lib/backup.server";
import { formatMoneySymbol } from "@/lib/proposal-helpers";
import { sendUnifiedEmail } from "@/lib/integrations.server";

const ShareSchema = z.object({
  proposalId: z.string().uuid(),
  sendEmail: z.boolean().optional(),
});

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export const Route = createFileRoute("/api/proposals/share")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        let raw: unknown;
        try {
          raw = await request.json();
        } catch {
          return Response.json({ ok: false, error: "Invalid JSON body" }, { status: 400 });
        }
        const parsed = ShareSchema.safeParse(raw);
        if (!parsed.success) {
          return Response.json({ ok: false, error: "Invalid proposalId" }, { status: 400 });
        }

        const { supabaseAdmin: typed } = await import("@/integrations/supabase/legacy-client.server");
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const db = typed as any;

        const { data: prop, error } = await db
          .from("proposals")
          .select("id, title, client_id, client_name, client_email, currency, total, status, valid_until, share_token")
          .eq("id", parsed.data.proposalId)
          .maybeSingle();

        if (error || !prop) {
          return Response.json({ ok: false, error: "Proposal not found." }, { status: 404 });
        }

        let shareToken = String(prop.share_token || "").trim();
        const updates: Record<string, unknown> = {};
        if (!shareToken || shareToken.length < 12) {
          shareToken = randomBytes(18).toString("base64url");
          updates["share_token"] = shareToken;
        }
        if (parsed.data.sendEmail && String(prop.status || "draft") === "draft") {
          updates["status"] = "sent";
        }
        if (Object.keys(updates).length > 0) {
          updates["updated_at"] = new Date().toISOString();
          await db.from("proposals").update(updates).eq("id", prop.id);
        }

        const reqOrigin = new URL(request.url).origin;
        const baseOrigin =
          reqOrigin.includes("aymo.digital") ? "https://www.aymo.digital" : reqOrigin;
        const shareUrl = `${baseOrigin}/proposal/${encodeURIComponent(shareToken)}`;

        let emailResult: { ok: boolean; error?: string } | null = null;
        if (parsed.data.sendEmail) {
          const to = String(prop.client_email || "").trim().toLowerCase();
          if (!to || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
            return Response.json(
              { ok: false, error: "Add a valid client email on this proposal before sending.", shareUrl },
              { status: 400 },
            );
          }
          const formattedTotal = formatMoneySymbol(String(prop.currency || "USD"), Number(prop.total || 0));
          emailResult = await sendUnifiedEmail({
            to,
            subject: `Proposal Ready for Review: ${prop.title} — AYMO DIGITAL`,
            text: `Hi ${prop.client_name},\n\nYour proposal "${prop.title}" (${formattedTotal}) is ready to review and accept online:\n${shareUrl}${prop.valid_until ? `\n\nValid until: ${prop.valid_until}` : ""}\n\nWarm regards,\nAYMO DIGITAL`,
            html: `<div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;border:1px solid #e5e0d8;border-radius:16px;background:#faf8f5;color:#261a14;"><p style="margin:0 0 6px;font-size:11px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#6366f1;">Proposal Ready</p><h2 style="margin:0 0 12px;">${escapeHtml(String(prop.title))}</h2><p style="margin:0 0 14px;font-size:14px;line-height:1.6;">Hi ${escapeHtml(String(prop.client_name))}, your proposal for <strong>${escapeHtml(formattedTotal)}</strong> is ready to review, sign, and download as PDF.</p>${prop.valid_until ? `<p style="margin:0 0 16px;font-size:12px;color:#5c4d44;">Valid until: ${escapeHtml(String(prop.valid_until))}</p>` : ""}<a href="${shareUrl}" style="display:inline-block;padding:12px 22px;border-radius:10px;background:#261a14;color:#fff;text-decoration:none;font-size:13px;font-weight:700;">Review &amp; E-Sign Proposal</a></div>`,
            eventType: "proposal_sent",
            clientId: prop.client_id ? String(prop.client_id) : null,
          });
        }

        return Response.json({
          ok: true,
          shareToken,
          shareUrl,
          emailSent: Boolean(emailResult?.ok),
          emailError: emailResult && !emailResult.ok ? emailResult.error : null,
        });
      },
    },
  },
});
