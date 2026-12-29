import { createFileRoute } from "@tanstack/react-router";
import fs from "node:fs/promises";
import path from "node:path";

const SAFE_NAME_RE = /^(video|image)-[a-z0-9]+-[a-f0-9]{12}\.(mp4|webm|mov|m4v|png|jpg|webp)$/i;

const MIME_MAP: Record<string, string> = {
  mp4: "video/mp4",
  webm: "video/webm",
  mov: "video/quicktime",
  m4v: "video/x-m4v",
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
};

export const Route = createFileRoute("/api/public/proof-file/$name")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const name = params.name || "";
        if (!SAFE_NAME_RE.test(name)) {
          return new Response("Not found", { status: 404 });
        }
        const filePath = path.resolve(process.cwd(), "uploads", "proof", name);
        try {
          const data = await fs.readFile(filePath);
          const ext = name.split(".").pop()?.toLowerCase() || "mp4";
          return new Response(new Uint8Array(data), {
            headers: {
              "content-type": MIME_MAP[ext] || "application/octet-stream",
              "cache-control": "public, max-age=31536000, immutable",
              "x-content-type-options": "nosniff",
            },
          });
        } catch {
          return new Response("Not found", { status: 404 });
        }
      },
    },
  },
});
