import { createFileRoute } from "@tanstack/react-router";
import crypto from "node:crypto";
import { authorizeAdminBearer } from "@/lib/backup.server";
import { validateProofUploadMeta } from "@/lib/proof-media-helpers";
import { uploadProofMediaToStorage } from "@/lib/proof-media.server";

export const Route = createFileRoute("/api/admin/proof-upload")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const auth = await authorizeAdminBearer(request);
        if (!auth.ok) {
          return Response.json({ ok: false, error: auth.error }, { status: auth.status });
        }

        let form: FormData;
        try {
          form = await request.formData();
        } catch {
          return Response.json({ ok: false, error: "Expected multipart/form-data upload." }, { status: 400 });
        }

        const file = form.get("file");
        if (!file || typeof file === "string") {
          return Response.json({ ok: false, error: "No file attached." }, { status: 400 });
        }

        const validated = validateProofUploadMeta({
          fileName: file.name || "upload.bin",
          mimeType: file.type || "",
          sizeBytes: file.size || 0,
        });
        if (!validated.ok) {
          return Response.json({ ok: false, error: validated.error }, { status: 400 });
        }

        const bytes = Buffer.from(await file.arrayBuffer());
        const safeName = `${validated.mediaType}-${Date.now().toString(36)}-${crypto.randomBytes(6).toString("hex")}.${validated.ext}`;
        const mimeType =
          validated.mediaType === "video"
            ? file.type || (validated.ext === "webm" ? "video/webm" : "video/mp4")
            : file.type || (validated.ext === "png" ? "image/png" : validated.ext === "jpg" ? "image/jpeg" : "image/webp");

        const uploaded = await uploadProofMediaToStorage({
          fileName: safeName,
          mimeType,
          bytes,
        });

        if (!uploaded.ok) {
          return Response.json({ ok: false, error: uploaded.error }, { status: 500 });
        }

        return Response.json({
          ok: true,
          url: uploaded.url,
          mediaType: validated.mediaType,
          storage: uploaded.storage,
        });
      },
    },
  },
});
