import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ArrowRight,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
  Video,
  Columns2,
  ShieldCheck,
} from "lucide-react";
import { adminAuthedFetch } from "@/lib/admin-auth-fetch";
import {
  DEFAULT_PROOF_MEDIA_CONFIG,
  makeProofId,
  parseVideoSource,
  type BeforeAfterProof,
  type ClientVideoTestimonial,
  type ProofMediaConfig,
} from "@/lib/proof-media-helpers";

export const Route = createFileRoute("/_authenticated/admin/proof-media")({
  head: () => ({
    meta: [
      { title: "Proof, Videos & Reviews — AYMO DIGITAL Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminProofMediaPage,
});

type TabKey = "founder" | "clients" | "before-after" | "google-social";

function MediaPreview({ url, poster }: { url: string; poster?: string }) {
  const parsed = parseVideoSource(url);
  if (!parsed) return null;
  if (parsed.embedUrl) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-xl border border-espresso/15 bg-black">
        <iframe
          src={parsed.embedUrl}
          title="Video preview"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          className="h-full w-full"
        />
      </div>
    );
  }
  return (
    <video
      src={parsed.src}
      poster={poster || undefined}
      controls
      preload="metadata"
      className="aspect-video w-full rounded-xl border border-espresso/15 bg-black object-contain"
    />
  );
}

function UploadButton({
  accept,
  label,
  onUploaded,
}: {
  accept: string;
  label: string;
  onUploaded: (url: string) => void;
}) {
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file: File | null) => {
    if (!file) return;
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await adminAuthedFetch("/api/admin/proof-upload", {
        method: "POST",
        body: form,
      });
      const json = (await res.json()) as { ok?: boolean; url?: string; error?: string };
      if (!res.ok || !json.ok || !json.url) {
        toast.error(json.error || "Upload failed.");
        return;
      }
      onUploaded(json.url);
      toast.success("File uploaded successfully.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-espresso/20 bg-white px-3 py-2 text-xs font-semibold text-espresso transition hover:border-primary hover:text-primary">
      {uploading ? <Loader2 className="size-3.5 animate-spin" /> : <Upload className="size-3.5" />}
      <span>{uploading ? "Uploading..." : label}</span>
      <input
        type="file"
        accept={accept}
        className="hidden"
        disabled={uploading}
        onChange={(e) => {
          const file = e.target.files?.[0] ?? null;
          void handleFile(file);
          e.currentTarget.value = "";
        }}
      />
    </label>
  );
}

const inputCls =
  "w-full rounded-lg border border-espresso/15 bg-white px-3 py-2 text-xs text-espresso outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/15";
const labelCls = "mb-1 block text-[11px] font-bold uppercase tracking-wide text-espresso/75";

function AdminProofMediaPage() {
  const [config, setConfig] = useState<ProofMediaConfig>(DEFAULT_PROOF_MEDIA_CONFIG);
  const [tab, setTab] = useState<TabKey>("founder");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminAuthedFetch("/api/admin/proof-media");
      const json = (await res.json()) as { ok?: boolean; config?: ProofMediaConfig; error?: string };
      if (res.ok && json.ok && json.config) {
        setConfig(json.config);
      } else {
        toast.error(json.error || "Could not load proof media settings.");
      }
    } catch {
      toast.error("Failed to fetch proof media settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadConfig();
  }, [loadConfig]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await adminAuthedFetch("/api/admin/proof-media", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(config),
      });
      const json = (await res.json()) as { ok?: boolean; config?: ProofMediaConfig; error?: string };
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Could not save changes.");
        return;
      }
      if (json.config) setConfig(json.config);
      toast.success("Proof & Videos saved live across the site!");
    } catch {
      toast.error("Save failed. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const addClientVideo = () => {
    const item: ClientVideoTestimonial = {
      id: makeProofId("cv"),
      enabled: true,
      clientName: "",
      companyName: "",
      location: "Islamabad, PK",
      serviceTag: "Web Development",
      quote: "",
      metricBadge: "",
      videoUrl: "",
      posterUrl: "",
      createdAt: new Date().toISOString(),
    };
    setConfig((prev) => ({ ...prev, clientVideos: [item, ...prev.clientVideos] }));
  };

  const updateClientVideo = (id: string, patch: Partial<ClientVideoTestimonial>) => {
    setConfig((prev) => ({
      ...prev,
      clientVideos: prev.clientVideos.map((v) => (v.id === id ? { ...v, ...patch } : v)),
    }));
  };

  const removeClientVideo = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      clientVideos: prev.clientVideos.filter((v) => v.id !== id),
    }));
  };

  const addBeforeAfter = () => {
    const item: BeforeAfterProof = {
      id: makeProofId("ba"),
      enabled: true,
      title: "",
      clientIndustry: "",
      serviceTag: "SEO & Speed",
      liveUrl: "",
      beforeLabel: "Before",
      beforeValue: "",
      afterLabel: "After",
      afterValue: "",
      beforeImageUrl: "",
      afterImageUrl: "",
      summary: "",
      createdAt: new Date().toISOString(),
    };
    setConfig((prev) => ({ ...prev, beforeAfterProofs: [item, ...prev.beforeAfterProofs] }));
  };

  const updateBeforeAfter = (id: string, patch: Partial<BeforeAfterProof>) => {
    setConfig((prev) => ({
      ...prev,
      beforeAfterProofs: prev.beforeAfterProofs.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  };

  const removeBeforeAfter = (id: string) => {
    setConfig((prev) => ({
      ...prev,
      beforeAfterProofs: prev.beforeAfterProofs.filter((p) => p.id !== id),
    }));
  };

  const fi = config.founderIntro;

  return (
    <div className="space-y-6 pb-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-espresso/10 pb-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-espresso">
            Proof, Videos &amp; Reviews Studio
          </h1>
          <p className="mt-1 text-xs text-foreground/65">
            Upload your Founder intro video, Client video testimonials, Before &amp; After proofs, and real Google Business Profile links. Appears live on Homepage, About, Contact, Offer page, and all 5 SEO landing pages.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/proof"
            className="inline-flex items-center gap-1.5 rounded-lg border border-espresso/15 bg-white px-3 py-2 text-xs font-semibold text-espresso hover:border-primary/40"
          >
            <ExternalLink className="size-3.5" /> View /proof
          </Link>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving || loading}
            className="inline-flex items-center gap-1.5 rounded-lg bg-espresso px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-cocoa disabled:opacity-60"
          >
            {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
            {saving ? "Saving..." : "Save & Publish Live"}
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "founder" as const, label: "Founder Intro Video", icon: Video },
          {
            key: "clients" as const,
            label: `Client Videos (${config.clientVideos.length})`,
            icon: Star,
          },
          {
            key: "before-after" as const,
            label: `Before & After Proof (${config.beforeAfterProofs.length})`,
            icon: Columns2,
          },
          {
            key: "google-social" as const,
            label: "Google Reviews & Brand",
            icon: ShieldCheck,
          },
        ].map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
              tab === key
                ? "bg-espresso text-white shadow-sm"
                : "border border-espresso/12 bg-white/80 text-espresso hover:border-primary/40"
            }`}
          >
            <Icon className="size-3.5" />
            {label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-espresso/10 bg-white/70 py-16 text-xs text-espresso/70">
          <Loader2 className="mr-2 size-4 animate-spin" /> Loading proof media configuration...
        </div>
      ) : (
        <>
          {/* Tab 1: Founder Intro Video */}
          {tab === "founder" && (
            <section className="grid gap-6 rounded-2xl border border-espresso/10 bg-white/75 p-6 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-7">
                <div className="flex items-center justify-between border-b border-espresso/10 pb-3">
                  <div>
                    <h2 className="font-display text-base font-bold text-espresso">Founder Intro Video</h2>
                    <p className="text-[11px] text-foreground/60">
                      Upload an MP4/WebM (max 50 MB) or paste a YouTube / Vimeo link.
                    </p>
                  </div>
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-espresso">
                    <input
                      type="checkbox"
                      checked={fi.enabled}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          founderIntro: { ...prev.founderIntro, enabled: e.target.checked },
                        }))
                      }
                      className="size-4 accent-primary"
                    />
                    Show on site
                  </label>
                </div>

                <div>
                  <label className={labelCls}>Video Headline</label>
                  <input
                    className={inputCls}
                    value={fi.title}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        founderIntro: { ...prev.founderIntro, title: e.target.value },
                      }))
                    }
                  />
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div>
                    <label className={labelCls}>Speaker Name</label>
                    <input
                      className={inputCls}
                      value={fi.speakerName}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          founderIntro: { ...prev.founderIntro, speakerName: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Role / Title</label>
                    <input
                      className={inputCls}
                      value={fi.speakerRole}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          founderIntro: { ...prev.founderIntro, speakerRole: e.target.value },
                        }))
                      }
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Duration Label</label>
                    <input
                      className={inputCls}
                      value={fi.durationLabel}
                      placeholder="60 sec intro"
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          founderIntro: { ...prev.founderIntro, durationLabel: e.target.value },
                        }))
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className={labelCls}>Video URL or Upload File</label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      className={`${inputCls} flex-1`}
                      placeholder="https://youtu.be/... or click Upload Video"
                      value={fi.videoUrl}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          founderIntro: { ...prev.founderIntro, videoUrl: e.target.value },
                        }))
                      }
                    />
                    <UploadButton
                      accept="video/mp4,video/webm,video/quicktime"
                      label="Upload Video"
                      onUploaded={(url) =>
                        setConfig((prev) => ({
                          ...prev,
                          founderIntro: { ...prev.founderIntro, videoUrl: url, enabled: true },
                        }))
                      }
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    Also plays silently behind the <strong>Homepage</strong> &amp; <strong>/landing-page</strong> hero backgrounds (when MP4/WebM). Keep 30s 720p videos compressed to <strong>5–12 MB (H.264 MP4)</strong> for fast mobile loading.
                  </p>
                </div>

                <div>
                  <label className={labelCls}>Poster Thumbnail (Optional)</label>
                  <div className="flex flex-wrap gap-2">
                    <input
                      className={`${inputCls} flex-1`}
                      placeholder="https://... or upload PNG/JPG/WebP"
                      value={fi.posterUrl}
                      onChange={(e) =>
                        setConfig((prev) => ({
                          ...prev,
                          founderIntro: { ...prev.founderIntro, posterUrl: e.target.value },
                        }))
                      }
                    />
                    <UploadButton
                      accept="image/png,image/jpeg,image/webp"
                      label="Upload Cover"
                      onUploaded={(url) =>
                        setConfig((prev) => ({
                          ...prev,
                          founderIntro: { ...prev.founderIntro, posterUrl: url },
                        }))
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className={labelCls}>Short Description</label>
                  <textarea
                    rows={3}
                    className={inputCls}
                    value={fi.summary}
                    onChange={(e) =>
                      setConfig((prev) => ({
                        ...prev,
                        founderIntro: { ...prev.founderIntro, summary: e.target.value },
                      }))
                    }
                  />
                </div>
              </div>

              <div className="space-y-3 lg:col-span-5">
                <p className={labelCls}>Live Preview</p>
                {fi.videoUrl ? (
                  <MediaPreview url={fi.videoUrl} poster={fi.posterUrl} />
                ) : (
                  <div className="flex aspect-video flex-col items-center justify-center rounded-xl border border-dashed border-espresso/20 bg-sand/40 px-6 text-center text-xs text-espresso/60">
                    <Video className="mb-2 size-6 text-primary/70" />
                    <p className="font-semibold text-espresso">No founder video uploaded yet</p>
                    <p className="mt-1">Upload a short 45–60s video or paste a YouTube/Vimeo URL to publish it immediately.</p>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Tab 2: Client Video Testimonials */}
          {tab === "clients" && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-espresso/10 bg-white/75 p-4">
                <p className="text-xs text-foreground/70">
                  Only real client video reviews will ever appear publicly. Empty entries stay hidden automatically.
                </p>
                <button
                  type="button"
                  onClick={addClientVideo}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-bold text-white hover:bg-primary/90"
                >
                  <Plus className="size-3.5" /> Add Client Video
                </button>
              </div>

              {config.clientVideos.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-espresso/20 bg-white/60 p-10 text-center text-xs text-espresso/65">
                  No client video testimonials added yet. Click <strong>Add Client Video</strong> to upload your first review.
                </div>
              ) : (
                <div className="space-y-4">
                  {config.clientVideos.map((item) => (
                    <div
                      key={item.id}
                      className="grid gap-4 rounded-2xl border border-espresso/10 bg-white/80 p-5 lg:grid-cols-12"
                    >
                      <div className="space-y-3 lg:col-span-8">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-espresso">
                            {item.clientName || "New Client Testimonial"}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => updateClientVideo(item.id, { enabled: !item.enabled })}
                              className="inline-flex items-center gap-1 rounded-md border border-espresso/15 px-2.5 py-1 text-[11px] font-semibold text-espresso"
                            >
                              {item.enabled ? <Eye className="size-3 text-emerald-600" /> : <EyeOff className="size-3 text-muted-foreground" />}
                              {item.enabled ? "Visible" : "Hidden"}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeClientVideo(item.id)}
                              className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="size-3" /> Delete
                            </button>
                          </div>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          <div>
                            <label className={labelCls}>Client Name</label>
                            <input
                              className={inputCls}
                              value={item.clientName}
                              onChange={(e) => updateClientVideo(item.id, { clientName: e.target.value })}
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Company</label>
                            <input
                              className={inputCls}
                              value={item.companyName}
                              onChange={(e) => updateClientVideo(item.id, { companyName: e.target.value })}
                            />
                          </div>
                          <div>
                            <label className={labelCls}>City / Country</label>
                            <input
                              className={inputCls}
                              value={item.location}
                              onChange={(e) => updateClientVideo(item.id, { location: e.target.value })}
                            />
                          </div>
                          <div>
                            <label className={labelCls}>Service / Outcome</label>
                            <input
                              className={inputCls}
                              placeholder="e.g. 3.4x ROAS"
                              value={item.metricBadge}
                              onChange={(e) => updateClientVideo(item.id, { metricBadge: e.target.value })}
                            />
                          </div>
                        </div>
                        <div>
                          <label className={labelCls}>Video URL or Upload</label>
                          <div className="flex flex-wrap gap-2">
                            <input
                              className={`${inputCls} flex-1`}
                              placeholder="YouTube, Vimeo, or uploaded video URL"
                              value={item.videoUrl}
                              onChange={(e) => updateClientVideo(item.id, { videoUrl: e.target.value })}
                            />
                            <UploadButton
                              accept="video/mp4,video/webm,video/quicktime"
                              label="Upload Video"
                              onUploaded={(url) => updateClientVideo(item.id, { videoUrl: url })}
                            />
                          </div>
                        </div>
                        <div className="grid gap-3 sm:grid-cols-2">
                          <div>
                            <label className={labelCls}>Cover Image URL / Upload</label>
                            <div className="flex gap-2">
                              <input
                                className={`${inputCls} flex-1`}
                                value={item.posterUrl}
                                onChange={(e) => updateClientVideo(item.id, { posterUrl: e.target.value })}
                              />
                              <UploadButton
                                accept="image/png,image/jpeg,image/webp"
                                label="Cover"
                                onUploaded={(url) => updateClientVideo(item.id, { posterUrl: url })}
                              />
                            </div>
                          </div>
                          <div>
                            <label className={labelCls}>Short Quote</label>
                            <input
                              className={inputCls}
                              value={item.quote}
                              placeholder="One verified line from the client..."
                              onChange={(e) => updateClientVideo(item.id, { quote: e.target.value })}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="lg:col-span-4">
                        <p className={labelCls}>Preview</p>
                        {item.videoUrl ? (
                          <MediaPreview url={item.videoUrl} poster={item.posterUrl} />
                        ) : (
                          <div className="flex aspect-video items-center justify-center rounded-xl border border-dashed border-espresso/20 bg-sand/40 text-xs text-espresso/60">
                            Upload or paste video link
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Tab 3: Before & After Proofs */}
          {tab === "before-after" && (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-espresso/10 bg-white/75 p-4">
                <p className="text-xs text-foreground/70">
                  Add real client results with live links, before/after numbers, and screenshots.
                </p>
                <button
                  type="button"
                  onClick={addBeforeAfter}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-bold text-white hover:bg-primary/90"
                >
                  <Plus className="size-3.5" /> Add Before &amp; After Proof
                </button>
              </div>

              {config.beforeAfterProofs.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-espresso/20 bg-white/60 p-10 text-center text-xs text-espresso/65">
                  No Before &amp; After case proofs added yet. Click <strong>Add Before &amp; After Proof</strong> to publish real project results.
                </div>
              ) : (
                <div className="space-y-4">
                  {config.beforeAfterProofs.map((proof) => (
                    <div
                      key={proof.id}
                      className="space-y-4 rounded-2xl border border-espresso/10 bg-white/80 p-5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-espresso">
                          {proof.title || "New Before & After Proof"}
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => updateBeforeAfter(proof.id, { enabled: !proof.enabled })}
                            className="inline-flex items-center gap-1 rounded-md border border-espresso/15 px-2.5 py-1 text-[11px] font-semibold text-espresso"
                          >
                            {proof.enabled ? <Eye className="size-3 text-emerald-600" /> : <EyeOff className="size-3 text-muted-foreground" />}
                            {proof.enabled ? "Visible" : "Hidden"}
                          </button>
                          <button
                            type="button"
                            onClick={() => removeBeforeAfter(proof.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-red-200 px-2.5 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="size-3" /> Delete
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                          <label className={labelCls}>Project Title</label>
                          <input
                            className={inputCls}
                            placeholder="Beauty Clinic Booking Site"
                            value={proof.title}
                            onChange={(e) => updateBeforeAfter(proof.id, { title: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Industry</label>
                          <input
                            className={inputCls}
                            placeholder="Healthcare / E-Commerce"
                            value={proof.clientIndustry}
                            onChange={(e) => updateBeforeAfter(proof.id, { clientIndustry: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Service Tag</label>
                          <input
                            className={inputCls}
                            placeholder="SEO & Speed"
                            value={proof.serviceTag}
                            onChange={(e) => updateBeforeAfter(proof.id, { serviceTag: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Live Website URL</label>
                          <input
                            className={inputCls}
                            placeholder="https://clientdomain.com"
                            value={proof.liveUrl}
                            onChange={(e) => updateBeforeAfter(proof.id, { liveUrl: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        <div>
                          <label className={labelCls}>Before Label</label>
                          <input
                            className={inputCls}
                            value={proof.beforeLabel}
                            onChange={(e) => updateBeforeAfter(proof.id, { beforeLabel: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>Before Metric</label>
                          <input
                            className={inputCls}
                            placeholder="e.g. 5.4s load / 12 leads"
                            value={proof.beforeValue}
                            onChange={(e) => updateBeforeAfter(proof.id, { beforeValue: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>After Label</label>
                          <input
                            className={inputCls}
                            value={proof.afterLabel}
                            onChange={(e) => updateBeforeAfter(proof.id, { afterLabel: e.target.value })}
                          />
                        </div>
                        <div>
                          <label className={labelCls}>After Metric</label>
                          <input
                            className={inputCls}
                            placeholder="e.g. 1.6s load / 68 leads"
                            value={proof.afterValue}
                            onChange={(e) => updateBeforeAfter(proof.id, { afterValue: e.target.value })}
                          />
                        </div>
                      </div>

                      <div className="grid gap-3 md:grid-cols-2">
                        <div>
                          <label className={labelCls}>Before Screenshot</label>
                          <div className="flex gap-2">
                            <input
                              className={`${inputCls} flex-1`}
                              placeholder="Upload or paste image URL"
                              value={proof.beforeImageUrl}
                              onChange={(e) => updateBeforeAfter(proof.id, { beforeImageUrl: e.target.value })}
                            />
                            <UploadButton
                              accept="image/png,image/jpeg,image/webp"
                              label="Upload"
                              onUploaded={(url) => updateBeforeAfter(proof.id, { beforeImageUrl: url })}
                            />
                          </div>
                        </div>
                        <div>
                          <label className={labelCls}>After Screenshot</label>
                          <div className="flex gap-2">
                            <input
                              className={`${inputCls} flex-1`}
                              placeholder="Upload or paste image URL"
                              value={proof.afterImageUrl}
                              onChange={(e) => updateBeforeAfter(proof.id, { afterImageUrl: e.target.value })}
                            />
                            <UploadButton
                              accept="image/png,image/jpeg,image/webp"
                              label="Upload"
                              onUploaded={(url) => updateBeforeAfter(proof.id, { afterImageUrl: url })}
                            />
                          </div>
                        </div>
                      </div>

                      <div>
                        <label className={labelCls}>Result Summary</label>
                        <textarea
                          rows={2}
                          className={inputCls}
                          placeholder="What problem existed, what AYMO built, and what verified outcome followed..."
                          value={proof.summary}
                          onChange={(e) => updateBeforeAfter(proof.id, { summary: e.target.value })}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Tab 4: Google Reviews & Brand Shortcuts */}
          {tab === "google-social" && (
            <section className="grid gap-6 rounded-2xl border border-espresso/10 bg-white/75 p-6 lg:grid-cols-2">
              <div className="space-y-4">
                <h2 className="font-display text-base font-bold text-espresso">
                  Google Business Profile &amp; Reviews
                </h2>
                <div>
                  <label className={labelCls}>Google Business Profile / Reviews URL</label>
                  <input
                    className={inputCls}
                    placeholder="https://g.page/r/..."
                    value={config.googleBusinessProfileUrl}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, googleBusinessProfileUrl: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Google Reviews Embed URL (Optional)</label>
                  <input
                    className={inputCls}
                    placeholder="Optional verified widget/iframe URL"
                    value={config.googleReviewsEmbedUrl}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, googleReviewsEmbedUrl: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <label className={labelCls}>Verified Reviews Note</label>
                  <input
                    className={inputCls}
                    placeholder="e.g. Verified reviews from Islamabad & UK clients"
                    value={config.googleReviewsNote}
                    onChange={(e) =>
                      setConfig((prev) => ({ ...prev, googleReviewsNote: e.target.value }))
                    }
                  />
                </div>
              </div>

              <div className="space-y-3 rounded-xl border border-espresso/10 bg-sand/40 p-5">
                <h3 className="font-display text-sm font-bold text-espresso">
                  Social Profiles &amp; Verified Office Setup
                </h3>
                <p className="text-xs leading-6 text-espresso/75">
                  To complete your website&apos;s trust signals and Google <code className="font-mono">sameAs</code> schema, add your real Facebook, Instagram, LinkedIn, YouTube, X/Twitter URLs and verified office address in the dedicated Brand &amp; Locations managers below. They auto-sync to the footer, Contact page, and schema immediately.
                </p>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Link
                    to="/admin/seo/brand"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-espresso px-3.5 py-2 text-xs font-bold text-white hover:bg-cocoa"
                  >
                    Open Brand &amp; Social Profiles <ArrowRight className="size-3.5" />
                  </Link>
                  <Link
                    to="/admin/seo/locations"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-espresso/20 bg-white px-3.5 py-2 text-xs font-bold text-espresso hover:border-primary/40"
                  >
                    Open Office Locations <ArrowRight className="size-3.5" />
                  </Link>
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
