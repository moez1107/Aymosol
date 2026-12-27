import { useMemo, useState, type CSSProperties, type FormEvent } from "react";
import {
  ArrowRight,
  Bike,
  Calculator,
  Check,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  Globe,
  LayoutDashboard,
  Loader2,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  MonitorSmartphone,
  Phone,
  QrCode,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingDown,
  UtensilsCrossed,
  X,
} from "lucide-react";
import {
  type LandingPageConfig,
  type LandingSection,
  type SectionBgTone,
} from "@/lib/landing-page-helpers";
import { getStoredAttribution } from "@/lib/attribution";
import { toast } from "sonner";

interface RestaurantLandingViewProps {
  config: LandingPageConfig;
  previewMode?: boolean;
  onSelectSection?: (sectionId: string) => void;
  activeSectionId?: string | null;
}

function formatPkr(amount: number): string {
  return `PKR ${Math.round(amount).toLocaleString("en-US")}`;
}

function renderHighlightedHeading(heading: string, highlight: string, accentHex: string) {
  const cleanHighlight = highlight.trim();
  if (!cleanHighlight || !heading.includes(cleanHighlight)) {
    return heading;
  }
  const idx = heading.indexOf(cleanHighlight);
  const before = heading.slice(0, idx);
  const after = heading.slice(idx + cleanHighlight.length);
  return (
    <>
      {before}
      <span style={{ color: accentHex }}>{cleanHighlight}</span>
      {after}
    </>
  );
}

function getToneClasses(tone: SectionBgTone): {
  wrapper: string;
  heading: string;
  body: string;
  muted: string;
  card: string;
  border: string;
  isDark: boolean;
} {
  if (tone === "dark") {
    return {
      wrapper: "bg-[#12100e] text-[#faf6f0]",
      heading: "text-[#faf6f0]",
      body: "text-[#d6cec4]",
      muted: "text-[#9f958a]",
      card: "bg-[#1b1815] border-[#2e2924]",
      border: "border-[#2e2924]",
      isDark: true,
    };
  }
  if (tone === "charcoal") {
    return {
      wrapper: "bg-[#1b1815] text-[#faf6f0]",
      heading: "text-[#faf6f0]",
      body: "text-[#d6cec4]",
      muted: "text-[#a49a8e]",
      card: "bg-[#12100e] border-[#312b25]",
      border: "border-[#312b25]",
      isDark: true,
    };
  }
  if (tone === "amber_tint") {
    return {
      wrapper: "bg-[#fff7ea] text-[#1a1512]",
      heading: "text-[#1a1512]",
      body: "text-[#4a3e34]",
      muted: "text-[#716154]",
      card: "bg-white border-[#ebd8b8]",
      border: "border-[#ebd8b8]",
      isDark: false,
    };
  }
  return {
    wrapper: "bg-[#f9f5ef] text-[#1a1512]",
    heading: "text-[#1a1512]",
    body: "text-[#4a423a]",
    muted: "text-[#73685d]",
    card: "bg-white border-[#e6ddd2]",
    border: "border-[#e6ddd2]",
    isDark: false,
  };
}

function getModuleIcon(index: number) {
  switch (index) {
    case 0:
      return Globe;
    case 1:
      return MonitorSmartphone;
    case 2:
      return ChefHat;
    case 3:
      return Bike;
    case 4:
      return QrCode;
    default:
      return LayoutDashboard;
  }
}

function CommissionCalculator({ accentHex }: { accentHex: string }) {
  const [monthlyOrders, setMonthlyOrders] = useState(900);
  const [avgOrderValue, setAvgOrderValue] = useState(1450);
  const [commissionPct, setCommissionPct] = useState(28);

  const stats = useMemo(() => {
    const monthlyGmv = monthlyOrders * avgOrderValue;
    const monthlyLost = Math.round((monthlyGmv * commissionPct) / 100);
    const yearlyLost = monthlyLost * 12;
    return { monthlyGmv, monthlyLost, yearlyLost };
  }, [monthlyOrders, avgOrderValue, commissionPct]);

  return (
    <div className="mt-12 rounded-3xl border border-[#3a322b] bg-[#12100e] p-6 sm:p-8 shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2e2924] pb-5">
        <div className="flex items-center gap-3">
          <div
            className="flex size-11 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: accentHex }}
          >
            <Calculator className="size-5" />
          </div>
          <div>
            <h3 className="text-lg font-extrabold text-[#faf6f0]">
              Live Commission Savings Calculator
            </h3>
            <p className="text-xs text-[#a49a8e]">
              Move the sliders to see how much cash stays in your restaurant.
            </p>
          </div>
        </div>
        <span className="text-xs font-bold uppercase tracking-wider text-emerald-400">
          Your System = 0% Cut
        </span>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
        <div className="space-y-6">
          <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-semibold text-[#e6dfd6]">Monthly Delivery Orders</span>
              <span className="font-extrabold text-[#faf6f0]">{monthlyOrders.toLocaleString()} orders</span>
            </div>
            <input
              type="range"
              min={150}
              max={5000}
              step={50}
              value={monthlyOrders}
              onChange={(e) => setMonthlyOrders(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#2e2924]"
              style={{ accentColor: accentHex }}
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-semibold text-[#e6dfd6]">Average Order Bill</span>
              <span className="font-extrabold text-[#faf6f0]">{formatPkr(avgOrderValue)}</span>
            </div>
            <input
              type="range"
              min={500}
              max={6000}
              step={50}
              value={avgOrderValue}
              onChange={(e) => setAvgOrderValue(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#2e2924]"
              style={{ accentColor: accentHex }}
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-semibold text-[#e6dfd6]">Current App Commission %</span>
              <span className="font-extrabold text-rose-400">{commissionPct}% per order</span>
            </div>
            <input
              type="range"
              min={15}
              max={35}
              step={1}
              value={commissionPct}
              onChange={(e) => setCommissionPct(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-[#2e2924]"
              style={{ accentColor: accentHex }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[#2e2924] bg-[#1a1613] p-6 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-[#a49a8e]">
            Estimated Direct Order Sales
          </p>
          <p className="mt-1 text-lg font-bold text-[#e6dfd6]">
            {formatPkr(stats.monthlyGmv)} / mo
          </p>

          <div className="my-5 h-px bg-[#2e2924]" />

          <p className="text-xs font-bold uppercase tracking-widest text-rose-400">
            Money Lost to Commission Apps
          </p>
          <p className="mt-2 text-3xl sm:text-4xl font-black tracking-tight text-white">
            {formatPkr(stats.monthlyLost)}
            <span className="text-sm font-semibold text-[#a49a8e]"> /mo</span>
          </p>
          <div className="mt-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-4 py-3">
            <p className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              You Keep Every Year With Your Own OS
            </p>
            <p className="mt-1 text-2xl font-black text-emerald-400">
              {formatPkr(stats.yearlyLost)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function DemoLeadForm({
  section,
  accentHex,
  whatsappHref,
  previewMode,
}: {
  section: LandingSection;
  accentHex: string;
  whatsappHref: string;
  previewMode?: boolean;
}) {
  const [ownerName, setOwnerName] = useState("");
  const [restaurantName, setRestaurantName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [city, setCity] = useState("");
  const [branches, setBranches] = useState("1 Branch");
  const [monthlyOrders, setMonthlyOrders] = useState("500–1,500 orders / mo");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (previewMode) {
      toast.info("Preview mode — live form submissions are disabled inside the builder.");
      return;
    }
    if (!ownerName.trim() || !restaurantName.trim() || !phone.trim() || !city.trim()) {
      toast.error("Please fill in your name, restaurant name, WhatsApp number, and city.");
      return;
    }

    setSubmitting(true);
    try {
      const attr = getStoredAttribution();
      const res = await fetch("/api/landing-page", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          ownerName,
          restaurantName,
          phone,
          email,
          city,
          branches,
          monthlyOrders,
          notes,
          ...(attr ? { attribution: attr } : {}),
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        toast.error(json.error || "Could not send request. Please message us on WhatsApp.");
        return;
      }
      setSubmitted(true);
      toast.success("Demo request received! Our team will WhatsApp you shortly.");
    } catch {
      toast.error("Network error. Please try again or tap WhatsApp.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <div className="rounded-3xl border border-emerald-500/30 bg-[#171c19] p-8 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-400">
          <CheckCircle2 className="size-8" />
        </div>
        <h3 className="mt-4 text-2xl font-extrabold text-white">
          Demo Request Confirmed!
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#c9d3cc]">
          Thank you, <strong className="text-white">{ownerName}</strong>. Our restaurant systems
          team has received the details for <strong className="text-white">{restaurantName}</strong>{" "}
          and will reach out on <strong className="text-white">{phone}</strong> with your 15-minute live walkthrough link.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 px-6 py-3 text-sm font-extrabold text-white hover:bg-emerald-600 transition-colors"
          >
            <MessageCircle className="size-4" />
            Fast-Track on WhatsApp
          </a>
          <button
            type="button"
            onClick={() => {
              setSubmitted(false);
              setNotes("");
            }}
            className="rounded-xl border border-[#3a322b] px-5 py-3 text-sm font-bold text-[#d6cec4] hover:border-white/40 transition-colors"
          >
            Submit Another Branch
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-3xl border border-[#312b25] bg-[#1a1613] p-6 sm:p-8 shadow-2xl space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#b6aba0]">
            Your Full Name *
          </label>
          <input
            type="text"
            required
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            placeholder="e.g. Usman Tariq"
            className="h-11 w-full rounded-xl border border-[#38312a] bg-[#12100e] px-3.5 text-sm text-white placeholder:text-[#6f665d] focus:border-amber-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#b6aba0]">
            Restaurant / Brand Name *
          </label>
          <input
            type="text"
            required
            value={restaurantName}
            onChange={(e) => setRestaurantName(e.target.value)}
            placeholder="e.g. Flame & Crust Grill"
            className="h-11 w-full rounded-xl border border-[#38312a] bg-[#12100e] px-3.5 text-sm text-white placeholder:text-[#6f665d] focus:border-amber-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#b6aba0]">
            WhatsApp / Phone Number *
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+92 300 1234567"
            className="h-11 w-full rounded-xl border border-[#38312a] bg-[#12100e] px-3.5 text-sm text-white placeholder:text-[#6f665d] focus:border-amber-500 focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#b6aba0]">
            City *
          </label>
          <input
            type="text"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Lahore / Islamabad / Karachi"
            className="h-11 w-full rounded-xl border border-[#38312a] bg-[#12100e] px-3.5 text-sm text-white placeholder:text-[#6f665d] focus:border-amber-500 focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#b6aba0]">
            Branches
          </label>
          <select
            value={branches}
            onChange={(e) => setBranches(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#38312a] bg-[#12100e] px-3 text-sm text-white focus:border-amber-500 focus:outline-none"
          >
            <option>1 Branch</option>
            <option>2–3 Branches</option>
            <option>4–10 Branches</option>
            <option>10+ / Franchise</option>
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#b6aba0]">
            Monthly Orders
          </label>
          <select
            value={monthlyOrders}
            onChange={(e) => setMonthlyOrders(e.target.value)}
            className="h-11 w-full rounded-xl border border-[#38312a] bg-[#12100e] px-3 text-sm text-white focus:border-amber-500 focus:outline-none"
          >
            <option>Under 500 orders / mo</option>
            <option>500–1,500 orders / mo</option>
            <option>1,500–4,000 orders / mo</option>
            <option>4,000+ orders / mo</option>
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#b6aba0]">
            Email (Optional)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@brand.com"
            className="h-11 w-full rounded-xl border border-[#38312a] bg-[#12100e] px-3.5 text-sm text-white placeholder:text-[#6f665d] focus:border-amber-500 focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-[#b6aba0]">
          Current Challenge or Setup Goal (Optional)
        </label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Want to replace foodpanda dependency, launch QR ordering, or sync kitchen printers..."
          className="w-full rounded-xl border border-[#38312a] bg-[#12100e] px-3.5 py-2.5 text-sm text-white placeholder:text-[#6f665d] focus:border-amber-500 focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-3 pt-1 sm:flex-row">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-xl px-6 text-sm font-extrabold text-white shadow-lg transition hover:brightness-110 disabled:opacity-60"
          style={{ backgroundColor: accentHex }}
        >
          {submitting ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Sending Request...
            </>
          ) : (
            <>
              {section.primaryCtaLabel || "Request Free Live Demo"}
              <ArrowRight className="size-4" />
            </>
          )}
        </button>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-6 text-sm font-bold text-emerald-300 hover:bg-emerald-500/20 transition-colors"
        >
          <MessageCircle className="size-4" />
          {section.secondaryCtaLabel || "Chat on WhatsApp"}
        </a>
      </div>

      <p className="text-center text-[11px] text-[#8d8278]">
        No obligation · 100% private · We show the live 5-in-1 dashboard on a quick 15-min call.
      </p>
    </form>
  );
}

export function RestaurantLandingView({
  config,
  previewMode = false,
  onSelectSection,
  activeSectionId,
}: RestaurantLandingViewProps) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);

  const g = config.global;
  const accentHex = /^#[0-9a-fA-F]{6}$/.test(g.accentHex) ? g.accentHex : "#D97706";
  const cleanWaDigits = g.whatsappNumber.replace(/\D/g, "") || "923001234567";
  const whatsappHref = `https://wa.me/${cleanWaDigits}?text=${encodeURIComponent(
    g.whatsappPrefill || "Hi! I want a live demo of the 5-in-1 Restaurant OS.",
  )}`;

  const visibleSections = config.sections.filter((s) => s.visible);

  const resolveHref = (href?: string) => {
    if (!href) return "#demo-form";
    if (href === "#whatsapp") return whatsappHref;
    return href;
  };

  const navLinks = [
    { label: "5-in-1 System", href: "#modules" },
    { label: "Savings Calculator", href: "#comparison" },
    { label: "Pricing", href: "#pricing" },
    { label: "FAQ", href: "#faq" },
  ];

  const sectionWrapperAttrs = (section: LandingSection) => {
    const isActive = previewMode && activeSectionId === section.id;
    return {
      onClick: previewMode && onSelectSection ? () => onSelectSection(section.id) : undefined,
      className: `relative scroll-mt-20 transition-all ${
        previewMode ? "cursor-pointer" : ""
      } ${isActive ? "ring-2 ring-inset ring-amber-400" : ""}`,
    };
  };

  const rootStyle = {
    "--restro-accent": accentHex,
  } as CSSProperties;

  return (
    <div style={rootStyle} className="min-h-screen bg-[#12100e] font-sans text-[#faf6f0] antialiased selection:bg-amber-500/30">
      {/* Announcement Bar */}
      {g.announcementEnabled && g.announcementText.trim() && (
        <div
          className="px-4 py-2 text-center text-[11px] font-extrabold tracking-wide text-white sm:text-xs"
          style={{ backgroundColor: accentHex }}
        >
          {g.announcementText}
        </div>
      )}

      {/* Standalone Restaurant Header */}
      <header className="sticky top-0 z-40 border-b border-[#2b2620] bg-[#12100e]/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <a href="#top" className="flex items-center gap-2.5 shrink-0">
            <div
              className="flex size-9 items-center justify-center rounded-xl text-white shadow-md"
              style={{ backgroundColor: accentHex }}
            >
              <UtensilsCrossed className="size-4.5" />
            </div>
            <div className="leading-none">
              <div className="text-sm font-black tracking-tight text-white sm:text-base">
                {g.brandName}
              </div>
              <div className="mt-0.5 hidden text-[10px] font-semibold uppercase tracking-widest text-[#a69b90] sm:block">
                {g.brandTagline}
              </div>
            </div>
          </a>

          <nav className="hidden items-center gap-6 md:flex">
            {navLinks.map((lnk) => (
              <a
                key={lnk.href}
                href={lnk.href}
                className="text-xs font-bold uppercase tracking-wider text-[#cfc6bc] transition-colors hover:text-white"
              >
                {lnk.label}
              </a>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="hidden h-9 items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 text-xs font-bold text-emerald-300 transition hover:bg-emerald-500/20 sm:inline-flex"
            >
              <MessageCircle className="size-3.5" />
              WhatsApp
            </a>
            <a
              href={resolveHref(g.headerCtaHref)}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs font-extrabold text-white shadow-md transition hover:brightness-110"
              style={{ backgroundColor: accentHex }}
            >
              {g.headerCtaLabel || "Book Free Demo"}
              <ArrowRight className="size-3.5" />
            </a>
            <button
              type="button"
              onClick={() => setMobileNavOpen((v) => !v)}
              className="inline-flex size-9 items-center justify-center rounded-xl border border-[#312b25] text-[#d6cec4] md:hidden"
              aria-label="Toggle navigation"
            >
              {mobileNavOpen ? <X className="size-4" /> : <Menu className="size-4" />}
            </button>
          </div>
        </div>

        {mobileNavOpen && (
          <div className="border-t border-[#2b2620] bg-[#161310] px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              {navLinks.map((lnk) => (
                <a
                  key={lnk.href}
                  href={lnk.href}
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-bold text-[#e6dfd6] hover:bg-white/5"
                >
                  {lnk.label}
                </a>
              ))}
            </div>
          </div>
        )}
      </header>

      <main id="top">
        {visibleSections.map((section) => {
          const tone = getToneClasses(section.tone);
          const anchorId =
            section.type === "modules_5in1"
              ? "modules"
              : section.type === "comparison"
                ? "comparison"
                : section.type === "pricing"
                  ? "pricing"
                  : section.type === "faq"
                    ? "faq"
                    : section.type === "cta_form"
                      ? "demo-form"
                      : section.id;

          const attrs = sectionWrapperAttrs(section);

          if (section.type === "hero") {
            return (
              <section
                key={section.id}
                id={anchorId}
                onClick={attrs.onClick}
                className={`${attrs.className} ${tone.wrapper} overflow-hidden py-14 sm:py-20 lg:py-24`}
              >
                <div
                  className="pointer-events-none absolute -top-24 left-1/2 h-96 w-[760px] -translate-x-1/2 rounded-full opacity-20 blur-3xl"
                  style={{ backgroundColor: accentHex }}
                />
                <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.08fr_0.92fr] lg:gap-12 lg:px-8">
                  <div>
                    {section.badge && (
                      <p
                        className="inline-flex items-center gap-2 rounded-lg border px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.14em]"
                        style={{
                          borderColor: `${accentHex}55`,
                          backgroundColor: `${accentHex}18`,
                          color: accentHex,
                        }}
                      >
                        <Sparkles className="size-3.5" />
                        {section.badge}
                      </p>
                    )}

                    <h1
                      className={`mt-5 text-3xl font-black leading-[1.08] tracking-tight sm:text-5xl lg:text-[54px] ${tone.heading}`}
                    >
                      {renderHighlightedHeading(section.heading, section.highlight, accentHex)}
                    </h1>

                    {section.subheading && (
                      <p className={`mt-5 max-w-xl text-base leading-relaxed sm:text-lg ${tone.body}`}>
                        {section.subheading}
                      </p>
                    )}

                    <div className="mt-7 flex flex-wrap items-center gap-3.5">
                      <a
                        href={resolveHref(section.primaryCtaHref)}
                        className="inline-flex h-12 items-center gap-2 rounded-xl px-7 text-sm font-extrabold text-white shadow-xl transition hover:brightness-110"
                        style={{ backgroundColor: accentHex }}
                      >
                        {section.primaryCtaLabel || "Get Free Live Demo"}
                        <ArrowRight className="size-4" />
                      </a>
                      {section.secondaryCtaLabel && (
                        <a
                          href={resolveHref(section.secondaryCtaHref)}
                          className={`inline-flex h-12 items-center gap-2 rounded-xl border px-6 text-sm font-bold transition ${
                            tone.isDark
                              ? "border-[#3c342c] bg-white/5 text-white hover:bg-white/10"
                              : "border-[#d8cec2] bg-white text-[#1a1512] hover:bg-[#f2ece4]"
                          }`}
                        >
                          {section.secondaryCtaLabel}
                        </a>
                      )}
                    </div>

                    {section.body && (
                      <p className={`mt-4 flex items-center gap-2 text-xs font-semibold ${tone.muted}`}>
                        <ShieldCheck className="size-4 text-emerald-400 shrink-0" />
                        {section.body}
                      </p>
                    )}

                    {section.items.length > 0 && (
                      <div className="mt-8 grid grid-cols-1 gap-3 border-t border-white/10 pt-6 sm:grid-cols-3">
                        {section.items.map((item) => (
                          <div key={item.id}>
                            <div className={`text-sm font-extrabold ${tone.heading}`}>{item.title}</div>
                            <div className={`mt-0.5 text-xs ${tone.muted}`}>{item.description}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="relative">
                    <div
                      className="overflow-hidden rounded-3xl border shadow-2xl"
                      style={{ borderColor: `${accentHex}38` }}
                    >
                      <img
                        src={section.imageUrl?.trim() || "/restaurant-os-hero.jpg"}
                        alt={section.heading}
                        className="aspect-[16/11] w-full object-cover"
                      />
                      <div className="grid grid-cols-3 divide-x divide-[#2d2722] border-t border-[#2d2722] bg-[#161310] px-3 py-3.5 text-center">
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-[#9d9286]">
                            Web Orders
                          </div>
                          <div className="mt-0.5 text-sm font-extrabold text-emerald-400">
                            0% Cut
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-[#9d9286]">
                            POS + KDS
                          </div>
                          <div className="mt-0.5 text-sm font-extrabold text-white">
                            Live Sync
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] font-bold uppercase tracking-wider text-[#9d9286]">
                            Rider &amp; QR
                          </div>
                          <div className="mt-0.5 text-sm font-extrabold" style={{ color: accentHex }}>
                            Built-In
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          if (section.type === "stats") {
            return (
              <section
                key={section.id}
                id={anchorId}
                onClick={attrs.onClick}
                className={`${attrs.className} ${tone.wrapper} border-y ${tone.border} py-12 sm:py-16`}
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  {(section.badge || section.heading) && (
                    <div className="mb-8 text-center">
                      {section.badge && (
                        <p className="text-[11px] font-extrabold uppercase tracking-[0.16em]" style={{ color: accentHex }}>
                          {section.badge}
                        </p>
                      )}
                      {section.heading && (
                        <h2 className={`mt-2 text-2xl font-black tracking-tight sm:text-3xl ${tone.heading}`}>
                          {renderHighlightedHeading(section.heading, section.highlight, accentHex)}
                        </h2>
                      )}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {section.items.map((item) => (
                      <div key={item.id} className={`rounded-2xl border p-5 text-center ${tone.card}`}>
                        <div className="text-2xl font-black sm:text-3xl" style={{ color: accentHex }}>
                          {item.metric || item.title}
                        </div>
                        <div className={`mt-1 text-sm font-bold ${tone.heading}`}>{item.title}</div>
                        {item.description && (
                          <div className={`mt-1 text-xs ${tone.muted}`}>{item.description}</div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          if (section.type === "pain_points") {
            return (
              <section
                key={section.id}
                id={anchorId}
                onClick={attrs.onClick}
                className={`${attrs.className} ${tone.wrapper} py-16 sm:py-22`}
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="mx-auto max-w-2xl text-center">
                    {section.badge && (
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.16em]" style={{ color: accentHex }}>
                        {section.badge}
                      </p>
                    )}
                    <h2 className={`mt-2 text-2xl font-black tracking-tight sm:text-4xl ${tone.heading}`}>
                      {renderHighlightedHeading(section.heading, section.highlight, accentHex)}
                    </h2>
                    {section.subheading && (
                      <p className={`mt-3 text-base leading-relaxed ${tone.body}`}>{section.subheading}</p>
                    )}
                  </div>

                  <div className="mt-10 grid gap-5 sm:grid-cols-2">
                    {section.items.map((item) => (
                      <div key={item.id} className={`rounded-2xl border p-6 shadow-sm ${tone.card}`}>
                        <div className="flex items-center justify-between gap-2">
                          {item.tag && (
                            <span className="text-[11px] font-extrabold uppercase tracking-widest text-rose-600">
                              {item.tag}
                            </span>
                          )}
                          <TrendingDown className="size-4 text-rose-500" />
                        </div>
                        <h3 className={`mt-2 text-lg font-extrabold ${tone.heading}`}>{item.title}</h3>
                        <p className={`mt-2 text-sm leading-relaxed ${tone.body}`}>{item.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          if (section.type === "modules_5in1") {
            return (
              <section
                key={section.id}
                id={anchorId}
                onClick={attrs.onClick}
                className={`${attrs.className} ${tone.wrapper} py-16 sm:py-24`}
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="mx-auto max-w-3xl text-center">
                    {section.badge && (
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.16em]" style={{ color: accentHex }}>
                        {section.badge}
                      </p>
                    )}
                    <h2 className={`mt-2 text-3xl font-black tracking-tight sm:text-4xl ${tone.heading}`}>
                      {renderHighlightedHeading(section.heading, section.highlight, accentHex)}
                    </h2>
                    {section.subheading && (
                      <p className={`mt-3 text-base leading-relaxed ${tone.body}`}>{section.subheading}</p>
                    )}
                  </div>

                  <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {section.items.map((item, idx) => {
                      const Icon = getModuleIcon(idx);
                      const isHi = Boolean(item.highlighted);
                      return (
                        <div
                          key={item.id}
                          className={`flex flex-col rounded-2xl border p-6 transition ${
                            isHi
                              ? "border-amber-500/50 bg-[#1f1a15] shadow-xl"
                              : tone.card
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <div
                              className="flex size-11 items-center justify-center rounded-xl text-white"
                              style={{ backgroundColor: isHi ? accentHex : "#2c251f" }}
                            >
                              <Icon className="size-5" />
                            </div>
                            {item.tag && (
                              <span
                                className="text-[10px] font-extrabold uppercase tracking-[0.14em]"
                                style={{ color: accentHex }}
                              >
                                {item.tag}
                              </span>
                            )}
                          </div>
                          <h3 className={`mt-4 text-xl font-extrabold ${tone.heading}`}>{item.title}</h3>
                          {item.subtitle && (
                            <p className={`mt-0.5 text-xs font-bold ${tone.muted}`}>{item.subtitle}</p>
                          )}
                          <p className={`mt-3 text-sm leading-relaxed ${tone.body}`}>{item.description}</p>
                          {item.bullets && item.bullets.length > 0 && (
                            <ul className="mt-5 space-y-2 border-t border-white/10 pt-4 text-xs font-semibold">
                              {item.bullets.map((b, bi) => (
                                <li key={`${item.id}-b-${bi}`} className="flex items-start gap-2">
                                  <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-400" />
                                  <span className={tone.body}>{b}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          }

          if (section.type === "comparison") {
            const rows = section.comparisonRows ?? [];
            return (
              <section
                key={section.id}
                id={anchorId}
                onClick={attrs.onClick}
                className={`${attrs.className} ${tone.wrapper} border-y ${tone.border} py-16 sm:py-22`}
              >
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                  <div className="mx-auto max-w-2xl text-center">
                    {section.badge && (
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.16em]" style={{ color: accentHex }}>
                        {section.badge}
                      </p>
                    )}
                    <h2 className={`mt-2 text-2xl font-black tracking-tight sm:text-4xl ${tone.heading}`}>
                      {renderHighlightedHeading(section.heading, section.highlight, accentHex)}
                    </h2>
                    {section.subheading && (
                      <p className={`mt-3 text-base ${tone.body}`}>{section.subheading}</p>
                    )}
                  </div>

                  {rows.length > 0 && (
                    <div className={`mt-10 overflow-hidden rounded-3xl border ${tone.border}`}>
                      <div className="grid grid-cols-3 bg-[#100e0c] px-4 py-4 text-xs font-extrabold uppercase tracking-wider sm:px-6">
                        <div className="text-[#a49a8e]">What Matters</div>
                        <div className="text-center text-rose-400">3rd-Party Apps</div>
                        <div className="text-center text-emerald-400">{g.brandName}</div>
                      </div>
                      <div className="divide-y divide-[#2d2722]">
                        {rows.map((r) => (
                          <div
                            key={r.id}
                            className="grid grid-cols-3 items-center gap-2 bg-[#161310] px-4 py-4 text-xs sm:px-6 sm:text-sm"
                          >
                            <div className="font-bold text-[#f2ece4]">{r.feature}</div>
                            <div className="text-center font-medium text-rose-300/90">{r.others}</div>
                            <div className="text-center font-extrabold text-emerald-400">{r.ours}</div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <CommissionCalculator accentHex={accentHex} />
                </div>
              </section>
            );
          }

          if (section.type === "how_it_works") {
            return (
              <section
                key={section.id}
                id={anchorId}
                onClick={attrs.onClick}
                className={`${attrs.className} ${tone.wrapper} py-16 sm:py-22`}
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="mx-auto max-w-2xl text-center">
                    {section.badge && (
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.16em]" style={{ color: accentHex }}>
                        {section.badge}
                      </p>
                    )}
                    <h2 className={`mt-2 text-2xl font-black tracking-tight sm:text-4xl ${tone.heading}`}>
                      {renderHighlightedHeading(section.heading, section.highlight, accentHex)}
                    </h2>
                    {section.subheading && (
                      <p className={`mt-3 text-base ${tone.body}`}>{section.subheading}</p>
                    )}
                  </div>

                  <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                    {section.items.map((item, idx) => (
                      <div key={item.id} className={`rounded-2xl border p-6 shadow-sm ${tone.card}`}>
                        <span
                          className="text-xs font-black uppercase tracking-widest"
                          style={{ color: accentHex }}
                        >
                          {item.tag || `STEP 0${idx + 1}`}
                        </span>
                        <h3 className={`mt-3 text-lg font-extrabold ${tone.heading}`}>{item.title}</h3>
                        <p className={`mt-2 text-sm leading-relaxed ${tone.body}`}>{item.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          if (section.type === "pricing") {
            return (
              <section
                key={section.id}
                id={anchorId}
                onClick={attrs.onClick}
                className={`${attrs.className} ${tone.wrapper} py-16 sm:py-24`}
              >
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                  <div className="mx-auto max-w-2xl text-center">
                    {section.badge && (
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.16em]" style={{ color: accentHex }}>
                        {section.badge}
                      </p>
                    )}
                    <h2 className={`mt-2 text-2xl font-black tracking-tight sm:text-4xl ${tone.heading}`}>
                      {renderHighlightedHeading(section.heading, section.highlight, accentHex)}
                    </h2>
                    {section.subheading && (
                      <p className={`mt-3 text-base ${tone.body}`}>{section.subheading}</p>
                    )}
                  </div>

                  <div className="mt-12 grid gap-6 lg:grid-cols-2">
                    {section.items.map((item) => {
                      const isHi = Boolean(item.highlighted);
                      return (
                        <div
                          key={item.id}
                          className={`flex flex-col rounded-3xl border p-7 sm:p-8 ${
                            isHi
                              ? "border-amber-500/60 bg-[#1e1914] shadow-2xl"
                              : tone.card
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className="text-xs font-extrabold uppercase tracking-widest"
                              style={{ color: accentHex }}
                            >
                              {item.tag || "PLAN"}
                            </span>
                            {isHi && (
                              <span className="rounded-md bg-emerald-500/15 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
                                Most Popular
                              </span>
                            )}
                          </div>
                          <h3 className={`mt-3 text-2xl font-black ${tone.heading}`}>{item.title}</h3>
                          {item.metric && (
                            <p className="mt-2 text-3xl font-black" style={{ color: accentHex }}>
                              {item.metric}
                            </p>
                          )}
                          {item.subtitle && (
                            <p className={`mt-1 text-xs font-semibold ${tone.muted}`}>{item.subtitle}</p>
                          )}
                          <p className={`mt-4 text-sm leading-relaxed ${tone.body}`}>{item.description}</p>
                          {item.bullets && item.bullets.length > 0 && (
                            <ul className="mt-6 space-y-2.5 border-t border-white/10 pt-5 text-sm">
                              {item.bullets.map((b, bi) => (
                                <li key={`${item.id}-pb-${bi}`} className="flex items-start gap-2.5">
                                  <Check className="mt-0.5 size-4 shrink-0 text-emerald-400" />
                                  <span className={tone.body}>{b}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                          <a
                            href="#demo-form"
                            className="mt-8 inline-flex h-12 items-center justify-center gap-2 rounded-xl px-6 text-sm font-extrabold text-white transition hover:brightness-110"
                            style={{ backgroundColor: isHi ? accentHex : "#2d2620" }}
                          >
                            Get Exact Quote &amp; Demo
                            <ArrowRight className="size-4" />
                          </a>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          }

          if (section.type === "testimonials") {
            return (
              <section
                key={section.id}
                id={anchorId}
                onClick={attrs.onClick}
                className={`${attrs.className} ${tone.wrapper} py-16 sm:py-22`}
              >
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                  <div className="mx-auto max-w-2xl text-center">
                    {section.badge && (
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.16em]" style={{ color: accentHex }}>
                        {section.badge}
                      </p>
                    )}
                    <h2 className={`mt-2 text-2xl font-black tracking-tight sm:text-4xl ${tone.heading}`}>
                      {renderHighlightedHeading(section.heading, section.highlight, accentHex)}
                    </h2>
                  </div>
                  <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {section.items.map((item) => (
                      <div key={item.id} className={`rounded-2xl border p-6 ${tone.card}`}>
                        {item.metric && (
                          <p className="text-xs font-extrabold uppercase tracking-wider text-emerald-400">
                            {item.metric}
                          </p>
                        )}
                        <p className={`mt-3 text-sm leading-relaxed ${tone.body}`}>
                          &ldquo;{item.description}&rdquo;
                        </p>
                        <div className="mt-5 flex items-center gap-2.5">
                          <div className="flex size-9 items-center justify-center rounded-full bg-amber-500/15 text-amber-400">
                            <Store className="size-4" />
                          </div>
                          <div>
                            <div className={`text-xs font-extrabold ${tone.heading}`}>{item.title}</div>
                            {item.subtitle && (
                              <div className={`text-[11px] ${tone.muted}`}>{item.subtitle}</div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </section>
            );
          }

          if (section.type === "faq") {
            return (
              <section
                key={section.id}
                id={anchorId}
                onClick={attrs.onClick}
                className={`${attrs.className} ${tone.wrapper} py-16 sm:py-22`}
              >
                <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
                  <div className="text-center">
                    {section.badge && (
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.16em]" style={{ color: accentHex }}>
                        {section.badge}
                      </p>
                    )}
                    <h2 className={`mt-2 text-2xl font-black tracking-tight sm:text-4xl ${tone.heading}`}>
                      {renderHighlightedHeading(section.heading, section.highlight, accentHex)}
                    </h2>
                  </div>
                  <div className="mt-10 space-y-3">
                    {section.items.map((item) => {
                      const isOpen = openFaqId === item.id;
                      return (
                        <div key={item.id} className={`rounded-2xl border overflow-hidden ${tone.card}`}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenFaqId(isOpen ? null : item.id);
                            }}
                            className={`flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-extrabold sm:text-base ${tone.heading}`}
                          >
                            <span>{item.title}</span>
                            <ChevronDown
                              className={`size-4 shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`}
                            />
                          </button>
                          {isOpen && (
                            <div className={`border-t px-5 py-4 text-sm leading-relaxed ${tone.border} ${tone.body}`}>
                              {item.description}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </section>
            );
          }

          if (section.type === "cta_form") {
            return (
              <section
                key={section.id}
                id="demo-form"
                onClick={attrs.onClick}
                className={`${attrs.className} ${tone.wrapper} py-16 sm:py-24`}
              >
                <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:px-8">
                  <div>
                    {section.badge && (
                      <p className="text-[11px] font-extrabold uppercase tracking-[0.16em]" style={{ color: accentHex }}>
                        {section.badge}
                      </p>
                    )}
                    <h2 className={`mt-2 text-3xl font-black tracking-tight sm:text-4xl ${tone.heading}`}>
                      {renderHighlightedHeading(section.heading, section.highlight, accentHex)}
                    </h2>
                    {section.subheading && (
                      <p className={`mt-4 text-base leading-relaxed ${tone.body}`}>{section.subheading}</p>
                    )}
                    {section.body && (
                      <p className={`mt-4 text-sm font-semibold ${tone.muted}`}>{section.body}</p>
                    )}
                    <div className="mt-6 space-y-2.5 text-sm font-semibold text-[#e6dfd6]">
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                        Live demo with POS, KDS, Website, Rider &amp; QR screens
                      </div>
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                        Custom savings estimate for your exact branch orders
                      </div>
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className="size-4 text-emerald-400 shrink-0" />
                        Zero commission · Launch in 7 days
                      </div>
                    </div>
                  </div>
                  <DemoLeadForm
                    section={section}
                    accentHex={accentHex}
                    whatsappHref={whatsappHref}
                    previewMode={previewMode}
                  />
                </div>
              </section>
            );
          }

          return (
            <section
              key={section.id}
              id={anchorId}
              onClick={attrs.onClick}
              className={`${attrs.className} ${tone.wrapper} py-14 sm:py-18`}
            >
              <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
                {section.badge && (
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.16em]" style={{ color: accentHex }}>
                    {section.badge}
                  </p>
                )}
                <h2 className={`mt-2 text-2xl font-black tracking-tight sm:text-4xl ${tone.heading}`}>
                  {renderHighlightedHeading(section.heading, section.highlight, accentHex)}
                </h2>
                {section.subheading && (
                  <p className={`mt-3 text-base font-medium ${tone.body}`}>{section.subheading}</p>
                )}
                {section.body && (
                  <p className={`mt-2 text-sm ${tone.muted}`}>{section.body}</p>
                )}
                {section.primaryCtaLabel && (
                  <div className="mt-6">
                    <a
                      href={resolveHref(section.primaryCtaHref)}
                      className="inline-flex h-12 items-center gap-2 rounded-xl px-7 text-sm font-extrabold text-white shadow-lg transition hover:brightness-110"
                      style={{ backgroundColor: accentHex }}
                    >
                      {section.primaryCtaLabel}
                      <ArrowRight className="size-4" />
                    </a>
                  </div>
                )}
              </div>
            </section>
          );
        })}
      </main>

      {/* Standalone Restaurant Footer */}
      <footer className="border-t border-[#2b2620] bg-[#0c0a09] py-12 text-[#b8ada2]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-[1.3fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-2.5">
                <div
                  className="flex size-9 items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: accentHex }}
                >
                  <UtensilsCrossed className="size-4.5" />
                </div>
                <span className="text-base font-black tracking-tight text-white">
                  {g.brandName}
                </span>
              </div>
              <p className="mt-3 max-w-md text-xs leading-relaxed text-[#9f958a]">
                {g.footerNote}
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-extrabold uppercase tracking-wider text-white">Quick Links</div>
              <div className="flex flex-col gap-1.5 pt-1">
                {navLinks.map((lnk) => (
                  <a key={lnk.href} href={lnk.href} className="hover:text-white transition-colors">
                    {lnk.label}
                  </a>
                ))}
                <a href="#demo-form" className="hover:text-white transition-colors">
                  Book Live Demo
                </a>
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-extrabold uppercase tracking-wider text-white">Direct Contact</div>
              {g.footerAddress && (
                <p className="flex items-start gap-2 pt-1">
                  <MapPin className="mt-0.5 size-3.5 shrink-0" style={{ color: accentHex }} />
                  <span>{g.footerAddress}</span>
                </p>
              )}
              {g.footerPhone && (
                <p className="flex items-center gap-2">
                  <Phone className="size-3.5 shrink-0" style={{ color: accentHex }} />
                  <a href={`tel:${g.footerPhone.replace(/\s+/g, "")}`} className="hover:text-white">
                    {g.footerPhone}
                  </a>
                </p>
              )}
              {g.footerEmail && (
                <p className="flex items-center gap-2">
                  <Mail className="size-3.5 shrink-0" style={{ color: accentHex }} />
                  <a href={`mailto:${g.footerEmail}`} className="hover:text-white">
                    {g.footerEmail}
                  </a>
                </p>
              )}
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#221e1a] pt-6 text-[11px] text-[#7f756b]">
            <p>{g.footerCopyright}</p>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-emerald-400 hover:underline"
            >
              WhatsApp Restaurant Team →
            </a>
          </div>
        </div>
      </footer>

      {/* Dedicated Floating WhatsApp CTA (hidden in builder preview) */}
      {!previewMode && (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat on WhatsApp for 5-in-1 Restaurant OS"
          className="fixed bottom-5 right-5 z-50 inline-flex h-13 items-center gap-2 rounded-full bg-emerald-500 px-5 text-sm font-extrabold text-white shadow-2xl transition hover:scale-105 hover:bg-emerald-600"
        >
          <MessageCircle className="size-5" />
          <span className="hidden sm:inline">WhatsApp Demo</span>
        </a>
      )}
    </div>
  );
}
