import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Play,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import { JsonLd } from "@/components/seo/JsonLd";
import {
  buildVideoObjectSchema,
  parseVideoSource,
  type BeforeAfterProof,
  type ClientVideoTestimonial,
  type FounderIntroVideo,
  type ProofMediaConfig,
} from "@/lib/proof-media-helpers";
import { useBrandSettings } from "@/lib/seo-store";
import { useSiteSettings } from "@/lib/site-settings";

export interface PublicProofMediaPayload {
  ok: boolean;
  updatedAt: string;
  googleBusinessProfileUrl: string;
  googleReviewsEmbedUrl: string;
  googleReviewsNote: string;
  founderIntro: FounderIntroVideo | null;
  clientVideos: ClientVideoTestimonial[];
  beforeAfterProofs: BeforeAfterProof[];
}

const EMPTY_PUBLIC_PROOF: PublicProofMediaPayload = {
  ok: true,
  updatedAt: "",
  googleBusinessProfileUrl: "",
  googleReviewsEmbedUrl: "",
  googleReviewsNote: "",
  founderIntro: null,
  clientVideos: [],
  beforeAfterProofs: [],
};

let cachedProof: PublicProofMediaPayload | null = null;
let inflightProof: Promise<PublicProofMediaPayload> | null = null;

export function useProofMedia() {
  const [data, setData] = useState<PublicProofMediaPayload>(cachedProof ?? EMPTY_PUBLIC_PROOF);
  const [loaded, setLoaded] = useState(Boolean(cachedProof));

  useEffect(() => {
    let active = true;
    if (cachedProof) {
      setData(cachedProof);
      setLoaded(true);
      return;
    }
    if (!inflightProof) {
      inflightProof = fetch("/api/public/proof-media")
        .then((r) => r.json())
        .then((json: Partial<ProofMediaConfig> & { ok?: boolean }) => {
          const normalized: PublicProofMediaPayload = {
            ok: Boolean(json.ok),
            updatedAt: json.updatedAt || "",
            googleBusinessProfileUrl: json.googleBusinessProfileUrl || "",
            googleReviewsEmbedUrl: json.googleReviewsEmbedUrl || "",
            googleReviewsNote: json.googleReviewsNote || "",
            founderIntro: json.founderIntro ?? null,
            clientVideos: Array.isArray(json.clientVideos) ? json.clientVideos : [],
            beforeAfterProofs: Array.isArray(json.beforeAfterProofs) ? json.beforeAfterProofs : [],
          };
          cachedProof = normalized;
          return normalized;
        })
        .catch(() => EMPTY_PUBLIC_PROOF)
        .finally(() => {
          inflightProof = null;
        });
    }
    void inflightProof.then((result) => {
      if (!active) return;
      setData(result);
      setLoaded(true);
    });
    return () => {
      active = false;
    };
  }, []);

  return { data, loaded };
}

function VideoModalPlayer({
  videoUrl,
  posterUrl,
  title,
  onClose,
}: {
  videoUrl: string;
  posterUrl?: string;
  title: string;
  onClose: () => void;
}) {
  const parsed = parseVideoSource(videoUrl);
  if (!parsed) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-4xl overflow-hidden rounded-2xl bg-black shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close video"
          className="absolute right-3 top-3 z-10 inline-flex size-9 items-center justify-center rounded-full bg-black/70 text-white hover:bg-white hover:text-black"
        >
          <X className="size-4" />
        </button>
        {parsed.embedUrl ? (
          <div className="aspect-video w-full">
            <iframe
              src={`${parsed.embedUrl}&autoplay=1`}
              title={title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
        ) : (
          <video
            src={parsed.src}
            poster={posterUrl || undefined}
            controls
            autoPlay
            playsInline
            className="aspect-video w-full object-contain"
          />
        )}
      </div>
    </div>
  );
}

/**
 * Founder Intro Video — renders ONLY when Admin enables it with a real video URL.
 */
export function FounderIntroVideoSection({ compact = false }: { compact?: boolean }) {
  const { data } = useProofMedia();
  const [playing, setPlaying] = useState(false);

  const founder = data.founderIntro;
  if (!founder || !founder.videoUrl) return null;

  const parsed = parseVideoSource(founder.videoUrl);
  if (!parsed) return null;

  const poster = founder.posterUrl || parsed.thumbnailFallback || "";

  const schema = buildVideoObjectSchema({
    name: founder.title,
    description: founder.summary,
    ...(poster ? { thumbnailUrl: poster } : {}),
    ...(parsed.embedUrl ? { embedUrl: parsed.embedUrl } : { contentUrl: parsed.src }),
    uploadDate: data.updatedAt,
  });

  return (
    <section className={compact ? "w-full" : "page-shell py-14"}>
      <JsonLd data={schema} />
      <div
        className={`grid items-center gap-8 rounded-3xl border border-espresso/12 bg-white/80 p-6 shadow-soft backdrop-blur-md sm:p-8 ${
          compact ? "grid-cols-1" : "lg:grid-cols-12"
        }`}
      >
        <div className={compact ? "space-y-3" : "space-y-4 lg:col-span-5"}>
          <p className="eyebrow">Founder Walkthrough · {founder.durationLabel || "Intro Video"}</p>
          <h2 className="font-display text-2xl font-extrabold leading-tight text-espresso sm:text-3xl">
            {founder.title}
          </h2>
          <p className="text-sm leading-6 text-muted-foreground">{founder.summary}</p>
          <div className="pt-1 text-xs font-semibold text-espresso">
            {founder.speakerName} <span className="font-normal text-muted-foreground">— {founder.speakerRole}</span>
          </div>
          {founder.ctaHref && (
            <div className="pt-2">
              <Link
                to={founder.ctaHref}
                className="inline-flex items-center gap-2 rounded-full bg-espresso px-5 py-2.5 text-xs font-bold text-white transition hover:bg-cocoa"
              >
                {founder.ctaLabel || "Book a Strategy Call"}
                <ArrowRight className="size-3.5" />
              </Link>
            </div>
          )}
        </div>

        <div className={compact ? "" : "lg:col-span-7"}>
          <button
            type="button"
            onClick={() => setPlaying(true)}
            aria-label={`Play ${founder.title}`}
            className="group relative block aspect-video w-full overflow-hidden rounded-2xl border border-espresso/15 bg-espresso text-left shadow-md"
          >
            {poster ? (
              <img
                src={poster}
                alt={`${founder.speakerName} — ${founder.title}`}
                loading="lazy"
                className="h-full w-full object-cover opacity-90 transition duration-500 group-hover:scale-105 group-hover:opacity-100"
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-espresso via-cocoa to-espresso/90" />
            )}
            <span className="absolute inset-0 flex flex-col items-center justify-center bg-black/25 transition group-hover:bg-black/15">
              <span className="flex size-16 items-center justify-center rounded-full bg-white/95 text-espresso shadow-xl transition group-hover:scale-110">
                <Play className="ml-1 size-6 fill-espresso" />
              </span>
              <span className="mt-3 rounded-full bg-black/65 px-3 py-1 text-[11px] font-bold text-white">
                Play Video · {founder.durationLabel || "Watch Now"}
              </span>
            </span>
          </button>
        </div>
      </div>

      {playing && (
        <VideoModalPlayer
          videoUrl={founder.videoUrl}
          posterUrl={poster}
          title={founder.title}
          onClose={() => setPlaying(false)}
        />
      )}
    </section>
  );
}

/**
 * Real Client Video Testimonials — zero fake cards when empty.
 */
export function ClientVideoTestimonialsSection({ title = "Client Video Stories" }: { title?: string }) {
  const { data } = useProofMedia();
  const [active, setActive] = useState<ClientVideoTestimonial | null>(null);

  if (!data.clientVideos.length) return null;

  return (
    <section className="page-shell py-14">
      <div className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">Verified Client Videos</p>
        <h2 className="section-title">
          {title} <span>in their own words.</span>
        </h2>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {data.clientVideos.map((item) => {
          const parsed = parseVideoSource(item.videoUrl);
          const poster = item.posterUrl || parsed?.thumbnailFallback || "";
          return (
            <article
              key={item.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-espresso/12 bg-white shadow-soft"
            >
              <button
                type="button"
                onClick={() => setActive(item)}
                aria-label={`Play client review from ${item.clientName}`}
                className="group relative aspect-video w-full overflow-hidden bg-espresso"
              >
                {poster ? (
                  <img
                    src={poster}
                    alt={`${item.clientName} ${item.companyName} video testimonial`}
                    loading="lazy"
                    className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                  />
                ) : (
                  <div className="h-full w-full bg-gradient-to-br from-espresso to-cocoa" />
                )}
                <span className="absolute inset-0 flex items-center justify-center bg-black/25 group-hover:bg-black/15">
                  <span className="flex size-12 items-center justify-center rounded-full bg-white text-espresso shadow-lg transition group-hover:scale-110">
                    <Play className="ml-0.5 size-5 fill-espresso" />
                  </span>
                </span>
                {item.metricBadge && (
                  <span className="absolute bottom-3 left-3 rounded-full bg-emerald-600 px-3 py-1 text-[11px] font-bold text-white shadow">
                    {item.metricBadge}
                  </span>
                )}
              </button>

              <div className="flex flex-1 flex-col p-5">
                {item.quote && (
                  <p className="text-sm leading-6 text-foreground/85">&ldquo;{item.quote}&rdquo;</p>
                )}
                <div className="mt-auto pt-4">
                  <p className="text-sm font-bold text-espresso">{item.clientName}</p>
                  <p className="text-xs text-muted-foreground">
                    {[item.companyName, item.location].filter(Boolean).join(" · ")}
                  </p>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {active && (
        <VideoModalPlayer
          videoUrl={active.videoUrl}
          posterUrl={active.posterUrl}
          title={`${active.clientName} — ${active.companyName}`}
          onClose={() => setActive(null)}
        />
      )}
    </section>
  );
}

/**
 * Real Before & After Case Proof Cards — zero fake items when empty.
 */
export function BeforeAfterProofSection({
  heading = "Real Before & After Results",
}: {
  heading?: string;
}) {
  const { data } = useProofMedia();
  const [modes, setModes] = useState<Record<string, "before" | "after">>({});

  if (!data.beforeAfterProofs.length) return null;

  return (
    <section className="page-shell py-14">
      <div className="mx-auto max-w-2xl text-center">
        <p className="eyebrow">Measured Outcomes</p>
        <h2 className="section-title">
          {heading} <span>with live links.</span>
        </h2>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {data.beforeAfterProofs.map((proof) => {
          const activeMode = modes[proof.id] ?? "after";
          const img =
            activeMode === "before"
              ? proof.beforeImageUrl || proof.afterImageUrl
              : proof.afterImageUrl || proof.beforeImageUrl;

          return (
            <article
              key={proof.id}
              className="flex flex-col overflow-hidden rounded-2xl border border-espresso/12 bg-white shadow-soft"
            >
              {img && (
                <div className="relative aspect-[16/10] w-full overflow-hidden border-b border-espresso/10 bg-sand/30">
                  <img
                    src={img}
                    alt={`${proof.title} — ${activeMode === "before" ? proof.beforeLabel : proof.afterLabel}`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                  {proof.beforeImageUrl && proof.afterImageUrl && (
                    <div className="absolute right-3 top-3 inline-flex rounded-full border border-espresso/15 bg-white/95 p-0.5 text-[11px] font-bold shadow">
                      <button
                        type="button"
                        onClick={() => setModes((prev) => ({ ...prev, [proof.id]: "before" }))}
                        className={`rounded-full px-3 py-1 transition ${
                          activeMode === "before" ? "bg-espresso text-white" : "text-espresso"
                        }`}
                      >
                        {proof.beforeLabel || "Before"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setModes((prev) => ({ ...prev, [proof.id]: "after" }))}
                        className={`rounded-full px-3 py-1 transition ${
                          activeMode === "after" ? "bg-emerald-600 text-white" : "text-espresso"
                        }`}
                      >
                        {proof.afterLabel || "After"}
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-1 flex-col p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-primary">
                  <span>{[proof.clientIndustry, proof.serviceTag].filter(Boolean).join(" · ")}</span>
                  {proof.liveUrl && (
                    <a
                      href={proof.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-espresso hover:text-primary"
                    >
                      Visit Live Site <ExternalLink className="size-3" />
                    </a>
                  )}
                </div>

                <h3 className="mt-2 font-display text-xl font-bold text-espresso">{proof.title}</h3>

                {(proof.beforeValue || proof.afterValue) && (
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl border border-espresso/10 bg-sand/40 p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        {proof.beforeLabel || "Before"}
                      </p>
                      <p className="mt-1 text-sm font-extrabold text-espresso">{proof.beforeValue || "—"}</p>
                    </div>
                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                        {proof.afterLabel || "After"}
                      </p>
                      <p className="mt-1 text-sm font-extrabold text-emerald-900">{proof.afterValue || "—"}</p>
                    </div>
                  </div>
                )}

                {proof.summary && (
                  <p className="mt-4 text-sm leading-6 text-muted-foreground">{proof.summary}</p>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

/**
 * Verified Google Business Profile & Social Links Strip — ONLY displays real configured URLs.
 */
export function VerifiedProfilesStrip() {
  const { data } = useProofMedia();
  const { brand } = useBrandSettings();
  const { settings } = useSiteSettings();

  const mergedSocials = {
    ...(settings.social_links ?? {}),
    ...(brand.social_profiles ?? {}),
  };
  const socialEntries = Object.entries(mergedSocials).filter(
    ([, url]) => typeof url === "string" && url.trim().startsWith("http"),
  );
  const gbpUrl = data.googleBusinessProfileUrl;
  const officeLabel =
    brand.primary_address?.trim() ||
    settings.locations?.trim() ||
    "";

  if (!gbpUrl && socialEntries.length === 0 && !officeLabel) return null;

  return (
    <section className="page-shell py-8">
      <div className="flex flex-col gap-4 rounded-2xl border border-espresso/12 bg-white/75 p-5 shadow-xs sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            <ShieldCheck className="size-3.5" /> Verified Channels &amp; Presence
          </p>
          {officeLabel && (
            <p className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="size-3.5 text-primary" /> {officeLabel}
            </p>
          )}
          {data.googleReviewsNote && (
            <p className="text-xs text-foreground/75">{data.googleReviewsNote}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {gbpUrl && (
            <a
              href={gbpUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-espresso px-4 py-2 text-xs font-bold text-white transition hover:bg-cocoa"
            >
              <Star className="size-3.5 fill-amber-400 text-amber-400" />
              View Google Reviews
            </a>
          )}
          {socialEntries.map(([name, url]) => (
            <a
              key={name}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 rounded-full border border-espresso/15 bg-white px-3.5 py-2 text-xs font-semibold capitalize text-espresso transition hover:border-primary hover:text-primary"
            >
              <CheckCircle2 className="size-3 text-emerald-600" />
              {name}
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
