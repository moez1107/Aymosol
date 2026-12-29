export interface FounderIntroVideo {
  enabled: boolean;
  title: string;
  speakerName: string;
  speakerRole: string;
  durationLabel: string;
  summary: string;
  videoUrl: string;
  posterUrl: string;
  ctaLabel: string;
  ctaHref: string;
}

export interface ClientVideoTestimonial {
  id: string;
  enabled: boolean;
  clientName: string;
  companyName: string;
  location: string;
  serviceTag: string;
  quote: string;
  metricBadge: string;
  videoUrl: string;
  posterUrl: string;
  createdAt: string;
}

export interface BeforeAfterProof {
  id: string;
  enabled: boolean;
  title: string;
  clientIndustry: string;
  serviceTag: string;
  liveUrl: string;
  beforeLabel: string;
  beforeValue: string;
  afterLabel: string;
  afterValue: string;
  beforeImageUrl: string;
  afterImageUrl: string;
  summary: string;
  createdAt: string;
}

export interface ProofMediaConfig {
  updatedAt: string;
  googleBusinessProfileUrl: string;
  googleReviewsEmbedUrl: string;
  googleReviewsNote: string;
  founderIntro: FounderIntroVideo;
  clientVideos: ClientVideoTestimonial[];
  beforeAfterProofs: BeforeAfterProof[];
}

export const DEFAULT_PROOF_MEDIA_CONFIG: ProofMediaConfig = {
  updatedAt: new Date(0).toISOString(),
  googleBusinessProfileUrl: "",
  googleReviewsEmbedUrl: "",
  googleReviewsNote: "",
  founderIntro: {
    enabled: false,
    title: "How AYMO Digital Turns Websites & Ads Into Real Enquiries",
    speakerName: "Moez Rehman",
    speakerRole: "Founder & Managing Director",
    durationLabel: "60 sec intro",
    summary:
      "A quick walkthrough of how our Islamabad engineering & marketing team plans, builds, tracks, and hands over 100% client-owned growth systems.",
    videoUrl: "",
    posterUrl: "",
    ctaLabel: "Book a Free Strategy Call",
    ctaHref: "/contact?mode=booking",
  },
  clientVideos: [],
  beforeAfterProofs: [],
};

/**
 * Accepts only safe HTTPS/HTTP URLs or local root-relative paths (/uploads/..., /api/public/proof-file/...).
 */
export function sanitizeMediaUrl(raw: string | undefined | null): string {
  const val = (raw ?? "").trim();
  if (!val) return "";
  if (val.startsWith("/") && !val.startsWith("//")) {
    // Reject encoded control chars or traversal
    if (/[\s<>"]/.test(val) || val.includes("..")) return "";
    return val;
  }
  try {
    const u = new URL(val);
    if (u.protocol === "https:" || u.protocol === "http:") {
      return u.toString();
    }
    return "";
  } catch {
    return "";
  }
}

export type VideoSourceKind = "youtube" | "vimeo" | "file" | "unknown";

export interface ParsedVideoSource {
  kind: VideoSourceKind;
  src: string;
  embedUrl: string | null;
  thumbnailFallback: string | null;
}

export function parseVideoSource(rawUrl: string | undefined | null): ParsedVideoSource | null {
  const clean = sanitizeMediaUrl(rawUrl);
  if (!clean) return null;

  // Direct local upload or MP4/WebM/MOV file
  if (
    /\.(mp4|webm|mov|m4v)(\?.*)?$/i.test(clean) ||
    clean.startsWith("/api/public/proof-file/") ||
    clean.startsWith("/uploads/")
  ) {
    return {
      kind: "file",
      src: clean,
      embedUrl: null,
      thumbnailFallback: null,
    };
  }

  // YouTube (watch, youtu.be, shorts, embed)
  try {
    const u = new URL(clean);
    const host = u.hostname.replace(/^www\./i, "").toLowerCase();
    if (host === "youtu.be") {
      const id = u.pathname.replace(/^\/+/, "").split("/")[0] || "";
      if (/^[A-Za-z0-9_-]{6,15}$/.test(id)) {
        return {
          kind: "youtube",
          src: clean,
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
          thumbnailFallback: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        };
      }
    }
    if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
      let id = u.searchParams.get("v") || "";
      if (!id && u.pathname.startsWith("/shorts/")) id = u.pathname.split("/")[2] || "";
      if (!id && u.pathname.startsWith("/embed/")) id = u.pathname.split("/")[2] || "";
      if (/^[A-Za-z0-9_-]{6,15}$/.test(id)) {
        return {
          kind: "youtube",
          src: clean,
          embedUrl: `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1`,
          thumbnailFallback: `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
        };
      }
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const match = u.pathname.match(/\/(?:video\/)?(\d{5,15})/);
      if (match?.[1]) {
        return {
          kind: "vimeo",
          src: clean,
          embedUrl: `https://player.vimeo.com/video/${match[1]}?title=0&byline=0&portrait=0`,
          thumbnailFallback: null,
        };
      }
    }
  } catch {
    // Non-URL fallback handled below
  }

  return {
    kind: "file",
    src: clean,
    embedUrl: null,
    thumbnailFallback: null,
  };
}

export const ALLOWED_VIDEO_MIMES = new Set([
  "video/mp4",
  "video/webm",
  "video/quicktime",
  "video/x-m4v",
]);

export const ALLOWED_IMAGE_MIMES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
]);

export const MAX_VIDEO_UPLOAD_BYTES = 50 * 1024 * 1024; // 50 MB
export const MAX_IMAGE_UPLOAD_BYTES = 8 * 1024 * 1024; // 8 MB

export function validateProofUploadMeta(input: {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
}): { ok: true; mediaType: "video" | "image"; ext: string } | { ok: false; error: string } {
  const ext = (input.fileName.split(".").pop() || "").toLowerCase();
  const mime = (input.mimeType || "").toLowerCase();

  const isVideo =
    ALLOWED_VIDEO_MIMES.has(mime) || ["mp4", "webm", "mov", "m4v"].includes(ext);
  const isImage =
    ALLOWED_IMAGE_MIMES.has(mime) || ["png", "jpg", "jpeg", "webp"].includes(ext);

  if (!isVideo && !isImage) {
    return {
      ok: false,
      error: "Only MP4, WebM, MOV videos or PNG, JPG, WebP images are supported.",
    };
  }
  if (input.sizeBytes <= 0) {
    return { ok: false, error: "Uploaded file is empty." };
  }
  if (isVideo && input.sizeBytes > MAX_VIDEO_UPLOAD_BYTES) {
    return { ok: false, error: "Video file must be 50 MB or smaller. For larger files, paste a YouTube or Vimeo link." };
  }
  if (isImage && input.sizeBytes > MAX_IMAGE_UPLOAD_BYTES) {
    return { ok: false, error: "Image file must be 8 MB or smaller." };
  }

  const safeExt = isVideo
    ? (["mp4", "webm", "mov", "m4v"].includes(ext) ? ext : "mp4")
    : (["png", "jpg", "jpeg", "webp"].includes(ext) ? (ext === "jpeg" ? "jpg" : ext) : "webp");

  return { ok: true, mediaType: isVideo ? "video" : "image", ext: safeExt };
}

export function buildVideoObjectSchema(opts: {
  name: string;
  description: string;
  thumbnailUrl?: string;
  contentUrl?: string;
  embedUrl?: string | null;
  uploadDate?: string;
}) {
  const payload: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "VideoObject",
    name: opts.name,
    description: opts.description,
    uploadDate: (opts.uploadDate || new Date().toISOString()).slice(0, 10),
    publisher: {
      "@type": "Organization",
      name: "AYMO DIGITAL",
      logo: {
        "@type": "ImageObject",
        url: "https://www.aymo.digital/aymo-logo.png",
      },
    },
  };
  if (opts.thumbnailUrl) payload["thumbnailUrl"] = [opts.thumbnailUrl];
  if (opts.contentUrl) payload["contentUrl"] = opts.contentUrl;
  if (opts.embedUrl) payload["embedUrl"] = opts.embedUrl;
  return payload;
}

export function makeProofId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}
