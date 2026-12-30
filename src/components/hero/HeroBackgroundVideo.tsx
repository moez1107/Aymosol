import { useEffect, useRef, useState } from "react";
import { Pause, Play, Volume2, VolumeX, X } from "lucide-react";
import { parseVideoSource } from "@/lib/proof-media-helpers";

interface HeroBackgroundVideoProps {
  videoUrl?: string | null;
  posterUrl?: string | null;
  /** Optional custom scrim classes layered above the video and below hero content. */
  scrimClassName?: string;
  /** Fires whenever a direct looping video starts/stops being active behind the hero. */
  onActiveChange?: (active: boolean) => void;
  /** Where to pin the subtle playback/audio control pill. */
  controlsPositionClassName?: string;
  /** Title used for accessibility & modal label if a YouTube/Vimeo URL is supplied. */
  label?: string;
}

export function HeroBackgroundVideo({
  videoUrl,
  posterUrl,
  scrimClassName,
  onActiveChange,
  controlsPositionClassName = "bottom-4 right-4 sm:bottom-6 sm:right-6",
  label = "Watch walkthrough video",
}: HeroBackgroundVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [canPlay, setCanPlay] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [failed, setFailed] = useState(false);

  const parsed = parseVideoSource(videoUrl);
  const isDirectVideo = Boolean(parsed && parsed.kind === "file" && parsed.src && !failed);
  const isEmbedVideo = Boolean(parsed && parsed.embedUrl);
  const shouldPlayDirect = isDirectVideo && !reducedMotion;

  useEffect(() => {
    setFailed(false);
    setCanPlay(false);
    setIsPaused(false);
  }, [videoUrl]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    onActiveChange?.(shouldPlayDirect && canPlay);
  }, [shouldPlayDirect, canPlay, onActiveChange]);

  useEffect(() => {
    if (!modalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setModalOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modalOpen]);

  const togglePlay = () => {
    const el = videoRef.current;
    if (!el) return;
    if (el.paused) {
      void el.play().catch(() => {});
      setIsPaused(false);
    } else {
      el.pause();
      setIsPaused(true);
    }
  };

  const toggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    const next = !isMuted;
    el.muted = next;
    setIsMuted(next);
    if (!next && el.paused) {
      void el.play().catch(() => {});
      setIsPaused(false);
    }
  };

  if (!parsed) return null;

  const effectivePoster = posterUrl || parsed.thumbnailFallback || undefined;

  return (
    <>
      {shouldPlayDirect && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        >
          <video
            ref={videoRef}
            src={parsed.src}
            poster={effectivePoster}
            autoPlay
            muted={isMuted}
            loop
            playsInline
            preload="metadata"
            onCanPlay={() => setCanPlay(true)}
            onError={() => {
              setFailed(true);
              setCanPlay(false);
            }}
            className={`h-full w-full object-cover object-center transition-opacity duration-700 ${
              canPlay ? "opacity-100" : "opacity-0"
            }`}
          />
          {canPlay && (
            <div
              className={
                scrimClassName ||
                "absolute inset-0 bg-[linear-gradient(108deg,rgba(15,13,40,0.88)_0%,rgba(23,21,59,0.72)_48%,rgba(15,13,40,0.48)_100%)]"
              }
            />
          )}
        </div>
      )}

      {/* Subtle Floating Controls — Mute/Unmute & Pause/Play for direct bg video */}
      {shouldPlayDirect && canPlay && (
        <div
          className={`absolute z-20 flex items-center gap-1.5 ${controlsPositionClassName}`}
        >
          <button
            type="button"
            onClick={toggleMute}
            aria-label={isMuted ? "Unmute background video" : "Mute background video"}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-white/25 bg-[#0f0d28]/70 px-3 text-[11px] font-bold text-white backdrop-blur-md transition hover:bg-[#0f0d28]/90"
          >
            {isMuted ? (
              <>
                <VolumeX className="size-3.5 text-amber-300" />
                <span>Tap for sound</span>
              </>
            ) : (
              <>
                <Volume2 className="size-3.5 text-emerald-300" />
                <span>Sound on</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={togglePlay}
            aria-label={isPaused ? "Play background video" : "Pause background video"}
            className="inline-flex size-8 items-center justify-center rounded-full border border-white/25 bg-[#0f0d28]/70 text-white backdrop-blur-md transition hover:bg-[#0f0d28]/90"
          >
            {isPaused ? <Play className="ml-0.5 size-3.5" /> : <Pause className="size-3.5" />}
          </button>
        </div>
      )}

      {/* Lightweight launcher pill when YouTube/Vimeo link is used instead of direct MP4 */}
      {isEmbedVideo && (
        <div className={`absolute z-20 ${controlsPositionClassName}`}>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            aria-label={label}
            className="inline-flex h-9 items-center gap-2 rounded-full border border-white/30 bg-[#0f0d28]/75 px-3.5 text-xs font-bold text-white shadow-lg backdrop-blur-md transition hover:bg-[#0f0d28]/95"
          >
            <Play className="ml-0.5 size-3.5 fill-white" />
            <span>{label}</span>
          </button>
        </div>
      )}

      {modalOpen && parsed.embedUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={label}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl bg-black shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              aria-label="Close video"
              className="absolute right-3 top-3 z-10 inline-flex size-9 items-center justify-center rounded-full bg-black/70 text-white transition hover:bg-white hover:text-black"
            >
              <X className="size-4" />
            </button>
            <div className="aspect-video w-full">
              <iframe
                src={`${parsed.embedUrl}&autoplay=1`}
                title={label}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="h-full w-full"
              />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
