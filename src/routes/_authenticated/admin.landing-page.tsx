import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  Monitor,
  Plus,
  RotateCcw,
  Save,
  Settings2,
  Smartphone,
  Trash2,
  Upload,
} from "lucide-react";
import { RestaurantLandingView } from "@/components/landing/RestaurantLandingView";
import { adminAuthedFetch } from "@/lib/admin-auth-fetch";
import { confirmAction } from "@/components/ui/confirm-dialog";
import {
  createNewSection,
  DEFAULT_RESTAURANT_LANDING_CONFIG,
  SECTION_TYPE_LABELS,
  type LandingCardItem,
  type LandingComparisonRow,
  type LandingPageConfig,
  type LandingSection,
  type LandingSectionType,
  type SectionBgTone,
} from "@/lib/landing-page-helpers";

export const Route = createFileRoute("/_authenticated/admin/landing-page")({
  head: () => ({
    meta: [
      { title: "Restaurant Landing Page Builder — AYMO DIGITAL Admin" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminLandingPageBuilder,
});

function AdminLandingPageBuilder() {
  const [draft, setDraft] = useState<LandingPageConfig>(DEFAULT_RESTAURANT_LANDING_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [leftTab, setLeftTab] = useState<"sections" | "global">("sections");
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(
    DEFAULT_RESTAURANT_LANDING_CONFIG.sections[0]?.id ?? null,
  );
  const [newSectionType, setNewSectionType] = useState<LandingSectionType>("custom_banner");
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [dirty, setDirty] = useState(false);

  const loadConfig = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminAuthedFetch("/api/admin/landing-page");
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        config?: LandingPageConfig;
      };
      if (!res.ok || !json.ok || !json.config) {
        toast.error(json.error || "Could not load landing page builder config.");
        return;
      }
      setDraft(json.config);
      setSelectedSectionId(json.config.sections[0]?.id ?? null);
      setDirty(false);
    } catch {
      toast.error("Failed to fetch landing page settings.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadConfig();
  }, [loadConfig]);

  function updateGlobal<K extends keyof LandingPageConfig["global"]>(
    key: K,
    val: LandingPageConfig["global"][K],
  ) {
    setDraft((prev) => ({
      ...prev,
      global: { ...prev.global, [key]: val },
    }));
    setDirty(true);
  }

  function updateSection(id: string, patch: Partial<LandingSection>) {
    setDraft((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.id === id ? { ...s, ...patch } : s)),
    }));
    setDirty(true);
  }

  function moveSection(index: number, dir: -1 | 1) {
    setDraft((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.sections.length) return prev;
      const next = [...prev.sections];
      const [moved] = next.splice(index, 1);
      if (!moved) return prev;
      next.splice(target, 0, moved);
      return { ...prev, sections: next };
    });
    setDirty(true);
  }

  function duplicateSection(index: number) {
    setDraft((prev) => {
      const src = prev.sections[index];
      if (!src) return prev;
      const clone: LandingSection = {
        ...JSON.parse(JSON.stringify(src)),
        id: `sec-${src.type}-${Date.now().toString(36)}`,
      };
      const next = [...prev.sections];
      next.splice(index + 1, 0, clone);
      setSelectedSectionId(clone.id);
      return { ...prev, sections: next };
    });
    setDirty(true);
    toast.success("Section duplicated.");
  }

  async function deleteSection(id: string) {
    if (draft.sections.length <= 1) {
      toast.error("At least one section must remain on the page.");
      return;
    }
    const ok = await confirmAction({
      title: "Delete this section?",
      description: "Remove this block from the Restaurant 5-in-1 landing page draft?",
      confirmLabel: "Delete Section",
      destructive: true,
    });
    if (!ok) return;
    setDraft((prev) => {
      const next = prev.sections.filter((s) => s.id !== id);
      if (selectedSectionId === id) {
        setSelectedSectionId(next[0]?.id ?? null);
      }
      return { ...prev, sections: next };
    });
    setDirty(true);
  }

  function addSection() {
    const sec = createNewSection(newSectionType);
    setDraft((prev) => ({ ...prev, sections: [...prev.sections, sec] }));
    setSelectedSectionId(sec.id);
    setDirty(true);
    toast.success("New section added — edit it below.");
  }

  async function handlePublish() {
    setSaving(true);
    try {
      const res = await adminAuthedFetch("/api/admin/landing-page", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "save_config", config: draft }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        config?: LandingPageConfig;
      };
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Could not publish changes.");
        return;
      }
      if (json.config) setDraft(json.config);
      setDirty(false);
      toast.success("Landing page published live to /landing-page!");
    } catch {
      toast.error("Failed to publish landing page.");
    } finally {
      setSaving(false);
    }
  }

  async function handleResetDefault() {
    const ok = await confirmAction({
      title: "Reset landing page to default?",
      description: "This restores the original Restaurant 5-in-1 template and overwrites your edits.",
      confirmLabel: "Reset Live Page",
      destructive: true,
    });
    if (!ok) return;
    setSaving(true);
    try {
      const res = await adminAuthedFetch("/api/admin/landing-page", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "reset_default" }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        config?: LandingPageConfig;
        error?: string;
      };
      if (!res.ok || !json.ok || !json.config) {
        toast.error(json.error || "Could not reset template.");
        return;
      }
      setDraft(json.config);
      setSelectedSectionId(json.config.sections[0]?.id ?? null);
      setDirty(false);
      toast.success("Template reset to default.");
    } finally {
      setSaving(false);
    }
  }

  const activeSection = draft.sections.find((s) => s.id === selectedSectionId) ?? null;

  function updateCardItem(section: LandingSection, itemId: string, patch: Partial<LandingCardItem>) {
    updateSection(section.id, {
      items: section.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)),
    });
  }

  function addCardItem(section: LandingSection) {
    const item: LandingCardItem = {
      id: `item-${Date.now().toString(36)}`,
      tag: "NEW",
      title: "New Card Title",
      description: "Edit this description directly from the builder.",
    };
    updateSection(section.id, { items: [...section.items, item] });
  }

  function removeCardItem(section: LandingSection, itemId: string) {
    updateSection(section.id, { items: section.items.filter((it) => it.id !== itemId) });
  }

  function updateCompRow(
    section: LandingSection,
    rowId: string,
    patch: Partial<LandingComparisonRow>,
  ) {
    const rows = section.comparisonRows ?? [];
    updateSection(section.id, {
      comparisonRows: rows.map((r) => (r.id === rowId ? { ...r, ...patch } : r)),
    });
  }

  function addCompRow(section: LandingSection) {
    const rows = section.comparisonRows ?? [];
    updateSection(section.id, {
      comparisonRows: [
        ...rows,
        {
          id: `cmp-${Date.now().toString(36)}`,
          feature: "New Feature Comparison",
          others: "Limited / Extra Fee",
          ours: "Included Free",
        },
      ],
    });
  }

  function removeCompRow(section: LandingSection, rowId: string) {
    const rows = section.comparisonRows ?? [];
    updateSection(section.id, {
      comparisonRows: rows.filter((r) => r.id !== rowId),
    });
  }

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card p-3.5">
        <div>
          <h1 className="text-lg font-black tracking-tight">
            Restaurant 5-in-1 Landing Page Builder
          </h1>
          <p className="text-xs text-muted-foreground">
            Visual Elementor-style editor for <span className="font-mono">/landing-page</span>
            {dirty ? " · Unsaved changes" : " · All changes live"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
            <button
              type="button"
              onClick={() => setPreviewDevice("desktop")}
              className={`rounded-md p-1.5 ${
                previewDevice === "desktop" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              }`}
              title="Desktop preview"
            >
              <Monitor className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setPreviewDevice("mobile")}
              className={`rounded-md p-1.5 ${
                previewDevice === "mobile" ? "bg-primary text-primary-foreground" : "text-muted-foreground"
              }`}
              title="Mobile preview"
            >
              <Smartphone className="size-4" />
            </button>
          </div>

          <button
            type="button"
            disabled={saving}
            onClick={handleResetDefault}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-bold hover:border-destructive/50 hover:text-destructive"
          >
            <RotateCcw className="size-3.5" />
            Reset
          </button>

          <Link
            to="/landing-page"
            target="_blank"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-bold hover:border-primary/50"
          >
            <ExternalLink className="size-3.5" />
            Open Live
          </Link>

          <button
            type="button"
            disabled={saving || loading}
            onClick={handlePublish}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-xs font-extrabold text-primary-foreground hover:opacity-90 disabled:opacity-60"
          >
            {saving ? <Loader2 className="size-3.5 animate-spin" /> : <Save className="size-3.5" />}
            Publish Live
          </button>
        </div>
      </div>

      {/* Split-Screen Editor + Live Preview */}
      <div className="grid gap-4 lg:grid-cols-[420px_1fr]">
        {/* Left Sidebar Editor */}
        <aside className="flex max-h-[calc(100vh-190px)] flex-col overflow-hidden rounded-xl border border-border bg-card">
          <div className="grid grid-cols-2 border-b border-border p-1.5 gap-1">
            <button
              type="button"
              onClick={() => setLeftTab("sections")}
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-extrabold ${
                leftTab === "sections" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <Layers className="size-3.5" />
              Sections ({draft.sections.length})
            </button>
            <button
              type="button"
              onClick={() => setLeftTab("global")}
              className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs font-extrabold ${
                leftTab === "global" ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <Settings2 className="size-3.5" />
              Brand &amp; SEO
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
            {leftTab === "global" ? (
              <div className="space-y-3 text-xs">
                <div>
                  <label className="mb-1 block font-bold">Brand Name</label>
                  <input
                    value={draft.global.brandName}
                    onChange={(e) => updateGlobal("brandName", e.target.value)}
                    className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">Tagline</label>
                  <input
                    value={draft.global.brandTagline}
                    onChange={(e) => updateGlobal("brandTagline", e.target.value)}
                    className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm"
                  />
                </div>
                <div className="grid grid-cols-[1fr_72px] gap-2">
                  <div>
                    <label className="mb-1 block font-bold">Accent Hex Color</label>
                    <input
                      value={draft.global.accentHex}
                      onChange={(e) => updateGlobal("accentHex", e.target.value)}
                      className="h-9 w-full rounded-lg border border-border bg-background px-2.5 font-mono text-sm"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold">Pick</label>
                    <input
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(draft.global.accentHex) ? draft.global.accentHex : "#7C3AED"}
                      onChange={(e) => updateGlobal("accentHex", e.target.value)}
                      className="h-9 w-full cursor-pointer rounded-lg border border-border"
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2 font-bold">
                  <input
                    type="checkbox"
                    checked={draft.global.announcementEnabled}
                    onChange={(e) => updateGlobal("announcementEnabled", e.target.checked)}
                  />
                  Show Top Announcement Bar
                </label>
                <div>
                  <label className="mb-1 block font-bold">Announcement Text</label>
                  <textarea
                    rows={2}
                    value={draft.global.announcementText}
                    onChange={(e) => updateGlobal("announcementText", e.target.value)}
                    className="w-full rounded-lg border border-border bg-background p-2 text-xs"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="mb-1 block font-bold">Header CTA Text</label>
                    <input
                      value={draft.global.headerCtaLabel}
                      onChange={(e) => updateGlobal("headerCtaLabel", e.target.value)}
                      className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block font-bold">Header CTA Link</label>
                    <input
                      value={draft.global.headerCtaHref}
                      onChange={(e) => updateGlobal("headerCtaHref", e.target.value)}
                      className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block font-bold">WhatsApp Number (optional override)</label>
                  <input
                    value={draft.global.whatsappNumber}
                    onChange={(e) => updateGlobal("whatsappNumber", e.target.value)}
                    placeholder="Blank = auto uses Admin Site Settings number"
                    className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block font-bold">WhatsApp Prefill Message</label>
                  <textarea
                    rows={2}
                    value={draft.global.whatsappPrefill}
                    onChange={(e) => updateGlobal("whatsappPrefill", e.target.value)}
                    className="w-full rounded-lg border border-border bg-background p-2 text-xs"
                  />
                </div>
                <div className="border-t border-border pt-3 space-y-2.5">
                  <p className="font-extrabold uppercase tracking-wider text-muted-foreground">
                    Footer Details
                  </p>
                  <textarea
                    rows={2}
                    placeholder="Footer description"
                    value={draft.global.footerNote}
                    onChange={(e) => updateGlobal("footerNote", e.target.value)}
                    className="w-full rounded-lg border border-border bg-background p-2 text-xs"
                  />
                  <input
                    placeholder="Address / Coverage"
                    value={draft.global.footerAddress}
                    onChange={(e) => updateGlobal("footerAddress", e.target.value)}
                    className="h-8 w-full rounded-lg border border-border bg-background px-2.5 text-xs"
                  />
                  <input
                    placeholder="Phone"
                    value={draft.global.footerPhone}
                    onChange={(e) => updateGlobal("footerPhone", e.target.value)}
                    className="h-8 w-full rounded-lg border border-border bg-background px-2.5 text-xs"
                  />
                  <input
                    placeholder="Email"
                    value={draft.global.footerEmail}
                    onChange={(e) => updateGlobal("footerEmail", e.target.value)}
                    className="h-8 w-full rounded-lg border border-border bg-background px-2.5 text-xs"
                  />
                  <input
                    placeholder="Copyright line"
                    value={draft.global.footerCopyright}
                    onChange={(e) => updateGlobal("footerCopyright", e.target.value)}
                    className="h-8 w-full rounded-lg border border-border bg-background px-2.5 text-xs"
                  />
                </div>
                <div className="border-t border-border pt-3 space-y-2.5">
                  <p className="font-extrabold uppercase tracking-wider text-muted-foreground">
                    SEO Metadata
                  </p>
                  <input
                    placeholder="SEO Title"
                    value={draft.global.seoTitle}
                    onChange={(e) => updateGlobal("seoTitle", e.target.value)}
                    className="h-8 w-full rounded-lg border border-border bg-background px-2.5 text-xs"
                  />
                  <textarea
                    rows={2}
                    placeholder="SEO Meta Description"
                    value={draft.global.seoDescription}
                    onChange={(e) => updateGlobal("seoDescription", e.target.value)}
                    className="w-full rounded-lg border border-border bg-background p-2 text-xs"
                  />
                </div>
              </div>
            ) : (
              <>
                {/* Add New Block */}
                <div className="flex gap-2">
                  <select
                    value={newSectionType}
                    onChange={(e) => setNewSectionType(e.target.value as LandingSectionType)}
                    className="h-9 flex-1 rounded-lg border border-border bg-background px-2 text-xs font-semibold"
                  >
                    {(Object.keys(SECTION_TYPE_LABELS) as LandingSectionType[]).map((t) => (
                      <option key={t} value={t}>
                        {SECTION_TYPE_LABELS[t]}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={addSection}
                    className="inline-flex h-9 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-extrabold text-primary-foreground"
                  >
                    <Plus className="size-3.5" /> Add
                  </button>
                </div>

                {/* Section Order List */}
                <div className="space-y-1.5">
                  {draft.sections.map((sec, idx) => {
                    const active = sec.id === selectedSectionId;
                    return (
                      <div
                        key={sec.id}
                        onClick={() => setSelectedSectionId(sec.id)}
                        className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-xs transition ${
                          active
                            ? "border-primary bg-primary/8 font-bold"
                            : "border-border bg-background hover:border-primary/40"
                        } ${!sec.visible ? "opacity-55" : ""}`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="truncate font-bold">{sec.heading || sec.type}</div>
                          <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                            {sec.type.replace(/_/g, " ")}
                          </div>
                        </div>
                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveSection(idx, -1);
                            }}
                            disabled={idx === 0}
                            className="rounded p-1 hover:bg-muted disabled:opacity-30"
                            title="Move up"
                          >
                            <ArrowUp className="size-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveSection(idx, 1);
                            }}
                            disabled={idx === draft.sections.length - 1}
                            className="rounded p-1 hover:bg-muted disabled:opacity-30"
                            title="Move down"
                          >
                            <ArrowDown className="size-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              updateSection(sec.id, { visible: !sec.visible });
                            }}
                            className="rounded p-1 hover:bg-muted"
                            title={sec.visible ? "Hide section" : "Show section"}
                          >
                            {sec.visible ? <Eye className="size-3" /> : <EyeOff className="size-3" />}
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              duplicateSection(idx);
                            }}
                            className="rounded p-1 hover:bg-muted"
                            title="Duplicate"
                          >
                            <Copy className="size-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteSection(sec.id);
                            }}
                            className="rounded p-1 text-rose-500 hover:bg-rose-50"
                            title="Delete"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Active Section Field Editor */}
                {activeSection && (
                  <div className="space-y-3 border-t border-border pt-4 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold uppercase tracking-wider text-primary">
                        Editing: {activeSection.type.replace(/_/g, " ")}
                      </span>
                      <select
                        value={activeSection.tone}
                        onChange={(e) =>
                          updateSection(activeSection.id, {
                            tone: e.target.value as SectionBgTone,
                          })
                        }
                        className="h-7 rounded border border-border bg-background px-2 text-[11px] font-bold"
                      >
                        <option value="cream">Glass Light (Site Theme)</option>
                        <option value="amber_tint">Soft Lavender Tint</option>
                        <option value="charcoal">Deep Indigo Band</option>
                        <option value="dark">Midnight Indigo</option>
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block font-bold">Badge / Eyebrow</label>
                      <input
                        value={activeSection.badge}
                        onChange={(e) => updateSection(activeSection.id, { badge: e.target.value })}
                        className="h-8 w-full rounded-lg border border-border bg-background px-2.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">Heading</label>
                      <textarea
                        rows={2}
                        value={activeSection.heading}
                        onChange={(e) => updateSection(activeSection.id, { heading: e.target.value })}
                        className="w-full rounded-lg border border-border bg-background p-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">Accent Highlight Phrase</label>
                      <input
                        value={activeSection.highlight}
                        onChange={(e) =>
                          updateSection(activeSection.id, { highlight: e.target.value })
                        }
                        placeholder="Exact phrase inside heading to color"
                        className="h-8 w-full rounded-lg border border-border bg-background px-2.5"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">Subheading / Paragraph</label>
                      <textarea
                        rows={3}
                        value={activeSection.subheading}
                        onChange={(e) =>
                          updateSection(activeSection.id, { subheading: e.target.value })
                        }
                        className="w-full rounded-lg border border-border bg-background p-2"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block font-bold">Supporting Note / Body</label>
                      <textarea
                        rows={2}
                        value={activeSection.body}
                        onChange={(e) => updateSection(activeSection.id, { body: e.target.value })}
                        className="w-full rounded-lg border border-border bg-background p-2"
                      />
                    </div>

                    {activeSection.type === "hero" && (
                      <div className="space-y-2.5">
                        <div>
                          <label className="mb-1 block font-bold">Hero Image URL</label>
                          <input
                            value={activeSection.imageUrl ?? ""}
                            onChange={(e) =>
                              updateSection(activeSection.id, { imageUrl: e.target.value })
                            }
                            className="h-8 w-full rounded-lg border border-border bg-background px-2.5 font-mono"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-bold">
                            Hero Background Video (MP4 / WebM / YouTube)
                          </label>
                          <div className="flex gap-1.5">
                            <input
                              value={activeSection.videoUrl ?? ""}
                              onChange={(e) =>
                                updateSection(activeSection.id, { videoUrl: e.target.value })
                              }
                              placeholder="Leave blank to use /admin/proof-media video"
                              className="h-8 min-w-0 flex-1 rounded-lg border border-border bg-background px-2.5 font-mono text-[11px]"
                            />
                            <label className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-border bg-muted px-2.5 text-[11px] font-bold hover:bg-muted/80">
                              {uploadingVideo ? (
                                <Loader2 className="size-3 animate-spin" />
                              ) : (
                                <Upload className="size-3" />
                              )}
                              <span>{uploadingVideo ? "..." : "Upload"}</span>
                              <input
                                type="file"
                                accept="video/mp4,video/webm,video/quicktime"
                                disabled={uploadingVideo}
                                className="hidden"
                                onChange={async (e) => {
                                  const file = e.target.files?.[0];
                                  e.target.value = "";
                                  if (!file) return;
                                  setUploadingVideo(true);
                                  try {
                                    const fd = new FormData();
                                    fd.append("file", file);
                                    const res = await adminAuthedFetch("/api/admin/proof-upload", {
                                      method: "POST",
                                      body: fd,
                                    });
                                    const json = (await res.json()) as {
                                      ok?: boolean;
                                      url?: string;
                                      error?: string;
                                    };
                                    if (!res.ok || !json.ok || !json.url) {
                                      toast.error(json.error || "Video upload failed.");
                                      return;
                                    }
                                    updateSection(activeSection.id, { videoUrl: json.url });
                                    toast.success("Hero background video uploaded.");
                                  } catch {
                                    toast.error("Video upload failed.");
                                  } finally {
                                    setUploadingVideo(false);
                                  }
                                }}
                              />
                            </label>
                          </div>
                          <p className="mt-1 text-[10px] text-muted-foreground">
                            Optional override. Recommended: 720p H.264 MP4 under 12 MB.
                          </p>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="mb-1 block font-bold">Primary CTA Label</label>
                        <input
                          value={activeSection.primaryCtaLabel ?? ""}
                          onChange={(e) =>
                            updateSection(activeSection.id, { primaryCtaLabel: e.target.value })
                          }
                          className="h-8 w-full rounded-lg border border-border bg-background px-2"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-bold">Primary CTA Link</label>
                        <input
                          value={activeSection.primaryCtaHref ?? ""}
                          onChange={(e) =>
                            updateSection(activeSection.id, { primaryCtaHref: e.target.value })
                          }
                          className="h-8 w-full rounded-lg border border-border bg-background px-2"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-bold">Secondary CTA Label</label>
                        <input
                          value={activeSection.secondaryCtaLabel ?? ""}
                          onChange={(e) =>
                            updateSection(activeSection.id, { secondaryCtaLabel: e.target.value })
                          }
                          className="h-8 w-full rounded-lg border border-border bg-background px-2"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block font-bold">Secondary CTA Link</label>
                        <input
                          value={activeSection.secondaryCtaHref ?? ""}
                          onChange={(e) =>
                            updateSection(activeSection.id, { secondaryCtaHref: e.target.value })
                          }
                          className="h-8 w-full rounded-lg border border-border bg-background px-2"
                        />
                      </div>
                    </div>

                    {/* Comparison Table Rows Editor */}
                    {activeSection.type === "comparison" && (
                      <div className="space-y-2 border-t border-border pt-3">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold uppercase text-muted-foreground">
                            Comparison Rows
                          </span>
                          <button
                            type="button"
                            onClick={() => addCompRow(activeSection)}
                            className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-1 text-[11px] font-bold text-primary"
                          >
                            <Plus className="size-3" /> Row
                          </button>
                        </div>
                        {(activeSection.comparisonRows ?? []).map((row) => (
                          <div key={row.id} className="space-y-1.5 rounded-lg border border-border bg-background p-2">
                            <div className="flex items-center gap-1">
                              <input
                                value={row.feature}
                                onChange={(e) =>
                                  updateCompRow(activeSection, row.id, { feature: e.target.value })
                                }
                                placeholder="Feature"
                                className="h-7 flex-1 rounded border border-border px-2 font-bold"
                              />
                              <button
                                type="button"
                                onClick={() => removeCompRow(activeSection, row.id)}
                                className="text-rose-500 p-1"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                            <div className="grid grid-cols-2 gap-1.5">
                              <input
                                value={row.others}
                                onChange={(e) =>
                                  updateCompRow(activeSection, row.id, { others: e.target.value })
                                }
                                placeholder="3rd-party apps"
                                className="h-7 rounded border border-border px-2"
                              />
                              <input
                                value={row.ours}
                                onChange={(e) =>
                                  updateCompRow(activeSection, row.id, { ours: e.target.value })
                                }
                                placeholder="Your system"
                                className="h-7 rounded border border-border px-2"
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Cards / Items Editor */}
                    {activeSection.type !== "comparison" && activeSection.type !== "cta_form" && (
                      <div className="space-y-2 border-t border-border pt-3">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold uppercase text-muted-foreground">
                            Cards / Items ({activeSection.items.length})
                          </span>
                          <button
                            type="button"
                            onClick={() => addCardItem(activeSection)}
                            className="inline-flex items-center gap-1 rounded bg-primary/10 px-2 py-1 text-[11px] font-bold text-primary"
                          >
                            <Plus className="size-3" /> Add Item
                          </button>
                        </div>

                        {activeSection.items.map((item) => (
                          <div key={item.id} className="space-y-1.5 rounded-lg border border-border bg-background p-2.5">
                            <div className="flex items-center gap-1.5">
                              <input
                                value={item.tag ?? ""}
                                onChange={(e) =>
                                  updateCardItem(activeSection, item.id, { tag: e.target.value })
                                }
                                placeholder="Tag"
                                className="h-7 w-24 rounded border border-border px-1.5 text-[10px] font-bold uppercase"
                              />
                              <input
                                value={item.metric ?? ""}
                                onChange={(e) =>
                                  updateCardItem(activeSection, item.id, { metric: e.target.value })
                                }
                                placeholder="Metric / Price"
                                className="h-7 flex-1 rounded border border-border px-2 text-[11px]"
                              />
                              <button
                                type="button"
                                onClick={() => removeCardItem(activeSection, item.id)}
                                className="p-1 text-rose-500"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>
                            <input
                              value={item.title}
                              onChange={(e) =>
                                updateCardItem(activeSection, item.id, { title: e.target.value })
                              }
                              placeholder="Title"
                              className="h-7 w-full rounded border border-border px-2 font-bold"
                            />
                            <input
                              value={item.subtitle ?? ""}
                              onChange={(e) =>
                                updateCardItem(activeSection, item.id, { subtitle: e.target.value })
                              }
                              placeholder="Subtitle (optional)"
                              className="h-7 w-full rounded border border-border px-2"
                            />
                            <textarea
                              rows={2}
                              value={item.description}
                              onChange={(e) =>
                                updateCardItem(activeSection, item.id, {
                                  description: e.target.value,
                                })
                              }
                              placeholder="Description"
                              className="w-full rounded border border-border p-1.5"
                            />
                            {(activeSection.type === "modules_5in1" ||
                              activeSection.type === "pricing") && (
                              <>
                                <textarea
                                  rows={2}
                                  value={(item.bullets ?? []).join("\n")}
                                  onChange={(e) =>
                                    updateCardItem(activeSection, item.id, {
                                      bullets: e.target.value
                                        .split("\n")
                                        .map((b) => b.trim())
                                        .filter(Boolean),
                                    })
                                  }
                                  placeholder="Bullets (one per line)"
                                  className="w-full rounded border border-border p-1.5 text-[11px]"
                                />
                                <label className="flex items-center gap-1.5 text-[11px] font-semibold">
                                  <input
                                    type="checkbox"
                                    checked={Boolean(item.highlighted)}
                                    onChange={(e) =>
                                      updateCardItem(activeSection, item.id, {
                                        highlighted: e.target.checked,
                                      })
                                    }
                                  />
                                  Highlight card
                                </label>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </>
            )}
          </div>
        </aside>

        {/* Right Live Split-Screen Preview */}
        <section className="max-h-[calc(100vh-190px)] overflow-auto rounded-xl border border-border bg-[#eef2fb] p-2">
          <div
            className={`mx-auto overflow-hidden rounded-xl border border-border bg-white shadow-xl transition-all ${
              previewDevice === "mobile" ? "max-w-[390px]" : "w-full"
            }`}
          >
            <RestaurantLandingView
              config={draft}
              previewMode
              activeSectionId={selectedSectionId}
              onSelectSection={(id) => {
                setSelectedSectionId(id);
                setLeftTab("sections");
              }}
            />
          </div>
        </section>
      </div>
    </div>
  );
}
