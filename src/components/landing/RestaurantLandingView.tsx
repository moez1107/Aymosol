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

/**
 * Maps section background tones directly to the AYMO Digital site theme:
 * - "cream"      → Luminous frosted site mesh background + iOS Liquid Glass cards
 * - "amber_tint" → Soft violet/lavender tint (--sand) + crisp white glass cards
 * - "charcoal"   → Signature deep indigo contrast band (--espresso #1e1b4b)
 * - "dark"       → Deep midnight indigo band (#17153b)
 */
function getToneClasses(tone: SectionBgTone): {
  wrapper: string;
  heading: string;
  body: string;
  muted: string;
  card: string;
  border: string;
  divider: string;
  isDark: boolean;
} {
  if (tone === "charcoal") {
    return {
      wrapper: "bg-[#1e1b4b] text-white",
      heading: "text-white",
      body: "text-indigo-100/90",
      muted: "text-indigo-200/75",
      card: "bg-white/[0.08] border-white/15 backdrop-blur-xl",
      border: "border-white/15",
      divider: "border-white/12",
      isDark: true,
    };
  }
  if (tone === "dark") {
    return {
      wrapper: "bg-[#17153b] text-white",
      heading: "text-white",
      body: "text-indigo-100/90",
      muted: "text-indigo-200/75",
      card: "bg-white/[0.08] border-white/15 backdrop-blur-xl",
      border: "border-white/15",
      divider: "border-white/12",
      isDark: true,
    };
  }
  if (tone === "amber_tint") {
    return {
      wrapper: "bg-gradient-to-b from-[#f5f3ff]/90 via-[#f2f4fd]/90 to-[#f5f3ff]/90 text-foreground",
      heading: "text-espresso",
      body: "text-muted-foreground",
      muted: "text-muted-foreground/85",
      card: "ios-glass-card",
      border: "border-espresso/10",
      divider: "border-espresso/10",
      isDark: false,
    };
  }
  return {
    wrapper: "bg-transparent text-foreground",
    heading: "text-espresso",
    body: "text-muted-foreground",
    muted: "text-muted-foreground/85",
    card: "ios-glass-card",
    border: "border-espresso/10",
    divider: "border-espresso/10",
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
    <div className="mt-10 rounded-3xl border border-white/15 bg-white/[0.07] p-5 sm:p-8 backdrop-blur-xl shadow-2xl">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/12 pb-5">
        <div className="flex items-center gap-3">
          <div
            className="flex size-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg"
            style={{ backgroundColor: accentHex }}
          >
            <Calculator className="size-5" />
          </div>
          <div>
            <h3 className="font-display text-lg font-extrabold text-white">
              Live Commission Savings Calculator
            </h3>
            <p className="text-xs text-indigo-200/80">
              Slide to match your branch volume and see exact profit you keep.
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300 border border-emerald-400/25">
          <Check className="size-3.5" />
          Your System = 0% Cut
        </span>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
        <div className="space-y-6">
          <div>
            <div className="mb-2 flex items-center justify-between text-xs sm:text-sm">
              <span className="font-semibold text-indigo-100">Monthly Delivery Orders</span>
              <span className="font-extrabold text-white">
                {monthlyOrders.toLocaleString()} orders
              </span>
            </div>
            <input
              type="range"
              min={150}
              max={5000}
              step={50}
              value={monthlyOrders}
              onChange={(e) => setMonthlyOrders(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/15"
              style={{ accentColor: accentHex }}
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-xs sm:text-sm">
              <span className="font-semibold text-indigo-100">Average Order Bill</span>
              <span className="font-extrabold text-white">{formatPkr(avgOrderValue)}</span>
            </div>
            <input
              type="range"
              min={500}
              max={6000}
              step={50}
              value={avgOrderValue}
              onChange={(e) => setAvgOrderValue(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/15"
              style={{ accentColor: accentHex }}
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between text-xs sm:text-sm">
              <span className="font-semibold text-indigo-100">Current App Commission %</span>
              <span className="font-extrabold text-rose-300">{commissionPct}% per order</span>
            </div>
            <input
              type="range"
              min={15}
              max={35}
              step={1}
              value={commissionPct}
              onChange={(e) => setCommissionPct(Number(e.target.value))}
              className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/15"
              style={{ accentColor: accentHex }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-white/15 bg-white text-espresso p-5 sm:p-6 text-center shadow-xl">
          <p className="text-[11px] font-extrabold uppercase tracking-widest text-muted-foreground">
            Estimated Direct Order Sales
          </p>
          <p className="mt-1 font-display text-lg font-extrabold text-espresso">
            {formatPkr(stats.monthlyGmv)} / mo
          </p>

          <div className="my-4 h-px bg-border" />

          <p className="text-[11px] font-extrabold uppercase tracking-widest text-rose-600">
            Lost to Commission Apps Every Month
          </p>
          <p className="mt-1.5 font-display text-3xl sm:text-4xl font-black tracking-tight text-espresso">
            {formatPkr(stats.monthlyLost)}
            <span className="text-sm font-semibold text-muted-foreground"> /mo</span>
          </p>

          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
              Annual Profit You Keep With Your OS
            </p>
            <p className="mt-1 font-display text-2xl font-black text-emerald-700">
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
      <div className="rounded-3xl border border-emerald-200 bg-white p-7 sm:p-8 text-center text-espresso shadow-2xl">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
          <CheckCircle2 className="size-8" />
        </div>
        <h3 className="mt-4 font-display text-2xl font-extrabold text-espresso">
          Demo Request Confirmed!
        </h3>
        <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
          Thank you, <strong className="text-espresso">{ownerName}</strong>. Our restaurant systems
          team has received the details for{" "}
          <strong className="text-espresso">{restaurantName}</strong> and will reach out on{" "}
          <strong className="text-espresso">{phone}</strong> with your 15-minute live walkthrough
          link.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center gap-2 rounded-full bg-[#25D366] px-6 text-xs font-extrabold text-white shadow-md transition hover:bg-[#1fb858]"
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
            className="h-11 rounded-full border border-espresso/15 bg-white px-5 text-xs font-bold text-espresso transition hover:border-primary/40"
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
      className="rounded-3xl border border-white/80 bg-white/95 p-5 sm:p-8 text-espresso shadow-2xl backdrop-blur-xl space-y-4"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-espresso/75">
            Your Full Name *
          </label>
          <input
            type="text"
            required
            value={ownerName}
            onChange={(e) => setOwnerName(e.target.value)}
            placeholder="e.g. Usman Tariq"
            className="h-11 w-full rounded-xl border border-input bg-[#f8fafc] px-3.5 text-sm text-espresso placeholder:text-muted-foreground/70 focus:border-primary focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-espresso/75">
            Restaurant / Brand Name *
          </label>
          <input
            type="text"
            required
            value={restaurantName}
            onChange={(e) => setRestaurantName(e.target.value)}
            placeholder="e.g. Flame & Crust Grill"
            className="h-11 w-full rounded-xl border border-input bg-[#f8fafc] px-3.5 text-sm text-espresso placeholder:text-muted-foreground/70 focus:border-primary focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-espresso/75">
            WhatsApp / Phone Number *
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+92 300 1234567"
            className="h-11 w-full rounded-xl border border-input bg-[#f8fafc] px-3.5 text-sm text-espresso placeholder:text-muted-foreground/70 focus:border-primary focus:bg-white focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-espresso/75">
            City *
          </label>
          <input
            type="text"
            required
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Lahore / Islamabad / Karachi"
            className="h-11 w-full rounded-xl border border-input bg-[#f8fafc] px-3.5 text-sm text-espresso placeholder:text-muted-foreground/70 focus:border-primary focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-espresso/75">
            Branches
          </label>
          <select
            value={branches}
            onChange={(e) => setBranches(e.target.value)}
            className="h-11 w-full rounded-xl border border-input bg-[#f8fafc] px-3 text-sm text-espresso focus:border-primary focus:bg-white focus:outline-none"
          >
            <option>1 Branch</option>
            <option>2–3 Branches</option>
            <option>4–10 Branches</option>
            <option>10+ / Franchise</option>
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-espresso/75">
            Monthly Orders
          </label>
          <select
            value={monthlyOrders}
            onChange={(e) => setMonthlyOrders(e.target.value)}
            className="h-11 w-full rounded-xl border border-input bg-[#f8fafc] px-3 text-sm text-espresso focus:border-primary focus:bg-white focus:outline-none"
          >
            <option>Under 500 orders / mo</option>
            <option>500–1,500 orders / mo</option>
            <option>1,500–4,000 orders / mo</option>
            <option>4,000+ orders / mo</option>
          </select>
        </div>
        <div>
          <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-espresso/75">
            Email (Optional)
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="owner@brand.com"
            className="h-11 w-full rounded-xl border border-input bg-[#f8fafc] px-3.5 text-sm text-espresso placeholder:text-muted-foreground/70 focus:border-primary focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      <div>
        <label className="mb-1.5 block text-[11px] font-extrabold uppercase tracking-wider text-espresso/75">
          Current Challenge or Setup Goal (Optional)
        </label>
        <textarea
          rows={2}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="e.g. Want to stop commission apps, launch QR table ordering, or sync kitchen printers..."
          className="w-full rounded-xl border border-input bg-[#f8fafc] px-3.5 py-2.5 text-sm text-espresso placeholder:text-muted-foreground/70 focus:border-primary focus:bg-white focus:outline-none"
        />
      </div>

      <div className="flex flex-col gap-3 pt-1 sm:flex-row">
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-full px-6 text-sm font-extrabold text-white shadow-lg transition hover:brightness-110 disabled:opacity-60"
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
          className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#25D366] px-6 text-sm font-extrabold text-white shadow-md transition hover:bg-[#1fb858]"
        >
          <MessageCircle className="size-4" />
          {section.secondaryCtaLabel || "WhatsApp"}
        </a>
      </div>

      <p className="text-center text-[11px] font-medium text-muted-foreground">
        No obligation · 100% private · Quick 15-minute live walkthrough on your phone or laptop.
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
  const accentHex = /^#[0-9a-fA-F]{6}$/.test(g.accentHex) ? g.accentHex : "#7C3AED";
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
    { label: "Savings", href: "#comparison" },
    { label: "How It Works", href: "#how-it-works" },
    { label: "Pricing", href: "#pricing" },
    { label: "FAQ", href: "#faq" },
  ];

  const sectionWrapperAttrs = (section: LandingSection) => {
    const isActive = previewMode && activeSectionId === section.id;
    return {
      onClick: previewMode && onSelectSection ? () => onSelectSection(section.id) : undefined,
      className: `relative scroll-mt-24 transition-all ${
        previewMode ? "cursor-pointer" : ""
      } ${isActive ? "ring-2 ring-inset ring-primary" : ""}`,
    };
  };

  const rootStyle = {
    "--restro-accent": accentHex,
    backgroundImage:
      "radial-gradient(62rem 42rem at 8% -6%, rgba(124, 58, 237, 0.13), transparent 62%), radial-gradient(56rem 38rem at 92% 4%, rgba(56, 189, 248, 0.14), transparent 60%), radial-gradient(50rem 40rem at 52% 48%, rgba(196, 181, 253, 0.12), transparent 68%), linear-gradient(180deg, #f4f6fc 0%, #eef2fb 45%, #f5f3ff 100%)",
  } as CSSProperties;

  return (
    <div style={rootStyle} className="min-h-screen font-sans text-foreground antialiased">
      {/* Announcement Bar matching site's top urgency banner aesthetic */}
      {g.announcementEnabled && g.announcementText.trim() && (
        <div
          className="px-4 py-2 text-center text-[11px] font-extrabold tracking-wide text-white sm:text-xs"
          style={{
            background: `linear-gradient(90deg, #1e1b4b 0%, ${accentHex} 50%, #1e1b4b 100%)`,
          }}
        >
          {g.announcementText}
        </div>
      )}

      {/* Standalone Floating Pill Capsule Header matching site theme */}
      <header className="sticky top-0 z-40 px-3 pt-3 sm:px-6">
        <div className="mx-auto max-w-7xl rounded-full border border-white/85 bg-white/75 px-3.5 shadow-[0_16px_42px_-18px_rgba(30,27,75,0.22),0_0_0_1px_rgba(30,27,75,0.06)] backdrop-blur-2xl sm:px-5">
          <div className="flex h-15 items-center justify-between gap-3 sm:h-16">
            <a href="#top" className="flex min-w-0 items-center gap-2.5 shrink-0">
              <div
                className="flex size-9 shrink-0 items-center justify-center rounded-xl text-white shadow-md"
                style={{ backgroundColor: accentHex }}
              >
                <UtensilsCrossed className="size-4.5" />
              </div>
              <div className="min-w-0 leading-none">
                <div className="truncate font-display text-sm font-extrabold tracking-tight text-espresso sm:text-base">
                  {g.brandName}
                </div>
                <div className="mt-0.5 hidden truncate text-[10px] font-bold uppercase tracking-widest text-muted-foreground sm:block">
                  {g.brandTagline}
                </div>
              </div>
            </a>

            <nav className="hidden items-center gap-1 lg:flex" aria-label="Landing navigation">
              {navLinks.map((lnk) => (
                <a
                  key={lnk.href}
                  href={lnk.href}
                  className="rounded-full px-3 py-1.5 text-[13px] font-bold text-espresso/85 transition hover:bg-primary/10 hover:text-primary whitespace-nowrap"
                >
                  {lnk.label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="grid size-9 shrink-0 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_6px_16px_-6px_rgba(37,211,102,0.85)] transition hover:scale-105 hover:bg-[#1fb858] sm:inline-flex sm:w-auto sm:gap-1.5 sm:px-3.5 sm:text-xs sm:font-bold"
              >
                <MessageCircle className="size-4" />
                <span className="hidden sm:inline">WhatsApp</span>
              </a>
              <a
                href={resolveHref(g.headerCtaHref)}
                className="hidden h-9 items-center gap-1.5 rounded-full bg-espresso px-4 text-xs font-bold text-white shadow-[0_8px_22px_-10px_rgba(30,27,75,0.65)] transition hover:bg-cocoa sm:inline-flex sm:px-5 whitespace-nowrap"
              >
                <span>{g.headerCtaLabel || "Book Free Demo"}</span>
                <ArrowRight className="size-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setMobileNavOpen((v) => !v)}
                className="grid size-9 place-items-center rounded-full border border-espresso/12 bg-white/70 text-espresso lg:hidden"
                aria-label="Toggle navigation"
              >
                {mobileNavOpen ? <X className="size-4" /> : <Menu className="size-4" />}
              </button>
            </div>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileNavOpen && (
          <div className="mx-auto mt-2 max-w-7xl rounded-2xl border border-white/85 bg-white/95 p-3 shadow-xl backdrop-blur-2xl lg:hidden">
            <div className="flex flex-col gap-0.5">
              {navLinks.map((lnk) => (
                <a
                  key={lnk.href}
                  href={lnk.href}
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded-xl px-3.5 py-2.5 text-sm font-bold text-espresso transition hover:bg-primary/8 hover:text-primary"
                >
                  {lnk.label}
                </a>
              ))}
              <a
                href={resolveHref(g.headerCtaHref)}
                onClick={() => setMobileNavOpen(false)}
                className="mt-2 inline-flex h-11 items-center justify-center gap-2 rounded-full bg-espresso px-5 text-xs font-extrabold text-white"
              >
                {g.headerCtaLabel || "Book Free Demo"}
                <ArrowRight className="size-3.5" />
              </a>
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
                : section.type === "how_it_works"
                  ? "how-it-works"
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
                className={`${attrs.className} ${tone.wrapper} overflow-x-clip py-12 sm:py-18 lg:py-22`}
              >
                <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.06fr_0.94fr] lg:gap-12 lg:px-8">
                  <div>
                    {section.badge && (
                      <p
                        className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-[0.13em] shadow-xs"
                        style={{
                          borderColor: `${accentHex}30`,
                          backgroundColor: tone.isDark ? `${accentHex}24` : `${accentHex}10`,
                          color: tone.isDark ? "#ddd6fe" : accentHex,
                        }}
                      >
                        <Sparkles className="size-3.5 shrink-0" />
                        {section.badge}
                      </p>
                    )}

                    <h1
                      className={`mt-5 font-display text-3xl font-extrabold leading-[1.06] tracking-tight sm:text-5xl lg:text-[52px] ${tone.heading}`}
                    >
                      {renderHighlightedHeading(section.heading, section.highlight, tone.isDark ? "#c4b5fd" : accentHex)}
                    </h1>

                    {section.subheading && (
                      <p className={`mt-5 max-w-xl text-[15px] leading-relaxed sm:text-lg ${tone.body}`}>
                        {section.subheading}
                      </p>
                    )}

                    <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                      <a
                        href={resolveHref(section.primaryCtaHref)}
                        className="inline-flex h-12 items-center justify-center gap-2 rounded-full px-7 text-sm font-extrabold text-white shadow-[0_12px_28px_-10px_rgba(30,27,75,0.45)] transition hover:brightness-110"
                        style={{ backgroundColor: accentHex }}
                      >
                        {section.primaryCtaLabel || "Get Free Live Demo"}
                        <ArrowRight className="size-4" />
                      </a>
                      {section.secondaryCtaLabel && (
                        <a
                          href={resolveHref(section.secondaryCtaHref)}
                          className={`inline-flex h-12 items-center justify-center gap-2 rounded-full border px-6 text-sm font-bold transition ${
                            tone.isDark
                              ? "border-white/25 bg-white/10 text-white hover:bg-white/15"
                              : "border-espresso/15 bg-white/80 text-espresso hover:border-primary/40 hover:bg-white"
                          }`}
                        >
                          {section.secondaryCtaLabel}
                        </a>
                      )}
                    </div>

                    {section.body && (
                      <p className={`mt-4 flex items-center gap-2 text-xs font-semibold ${tone.muted}`}>
                        <ShieldCheck className="size-4 shrink-0 text-emerald-600" />
                        {section.body}
                      </p>
                    )}

                    {section.items.length > 0 && (
                      <div className={`mt-8 grid grid-cols-1 gap-4 border-t pt-6 sm:grid-cols-3 ${tone.divider}`}>
                        {section.items.map((item) => (
                          <div key={item.id}>
                            <div className={`font-display text-sm font-extrabold ${tone.heading}`}>
                              {item.title}
                            </div>
                            <div className={`mt-0.5 text-xs ${tone.muted}`}>{item.description}</div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Hero Visual Card styled with iOS Liquid Glass frame */}
                  <div className="relative">
                    <div className="ios-glass-panel overflow-hidden rounded-3xl p-2 sm:p-2.5 shadow-[0_28px_70px_-28px_rgba(30,27,75,0.28)]">
                      <div className="overflow-hidden rounded-2xl border border-espresso/8">
                        <img
                          src={section.imageUrl?.trim() || "/restaurant-os-hero.jpg"}
                          alt={section.heading}
                          className="aspect-[16/11] w-full object-cover"
                        />
                        <div className="grid grid-cols-3 divide-x divide-espresso/8 border-t border-espresso/8 bg-white/95 px-2 py-3.5 text-center sm:px-3">
                          <div>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground sm:text-[11px]">
                              Web Orders
                            </div>
                            <div className="mt-0.5 font-display text-xs font-extrabold text-emerald-600 sm:text-sm">
                              0% Cut
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground sm:text-[11px]">
                              POS + KDS
                            </div>
                            <div className="mt-0.5 font-display text-xs font-extrabold text-espresso sm:text-sm">
                              Live Sync
                            </div>
                          </div>
                          <div>
                            <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground sm:text-[11px]">
                              Rider &amp; QR
                            </div>
                            <div
                              className="mt-0.5 font-display text-xs font-extrabold sm:text-sm"
                              style={{ color: accentHex }}
                            >
                              Built-In
                            </div>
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
                        <p
                          className="text-[11px] font-extrabold uppercase tracking-[0.14em]"
                          style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                        >
                          {section.badge}
                        </p>
                      )}
                      {section.heading && (
                        <h2 className={`mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl ${tone.heading}`}>
                          {renderHighlightedHeading(section.heading, section.highlight, tone.isDark ? "#c4b5fd" : accentHex)}
                        </h2>
                      )}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
                    {section.items.map((item) => (
                      <div key={item.id} className={`rounded-2xl border p-4 sm:p-6 text-center ${tone.card}`}>
                        <div
                          className="font-display text-2xl font-black sm:text-3xl"
                          style={{ color: tone.isDark ? "#ddd6fe" : accentHex }}
                        >
                          {item.metric || item.title}
                        </div>
                        <div className={`mt-1.5 text-xs font-extrabold sm:text-sm ${tone.heading}`}>
                          {item.title}
                        </div>
                        {item.description && (
                          <div className={`mt-1 text-[11px] sm:text-xs ${tone.muted}`}>
                            {item.description}
                          </div>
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
                      <p
                        className="text-[11px] font-extrabold uppercase tracking-[0.14em]"
                        style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                      >
                        {section.badge}
                      </p>
                    )}
                    <h2 className={`mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-4xl ${tone.heading}`}>
                      {renderHighlightedHeading(section.heading, section.highlight, tone.isDark ? "#c4b5fd" : accentHex)}
                    </h2>
                    {section.subheading && (
                      <p className={`mt-3 text-sm leading-relaxed sm:text-base ${tone.body}`}>
                        {section.subheading}
                      </p>
                    )}
                  </div>

                  <div className="mt-10 grid gap-4 sm:grid-cols-2 sm:gap-5">
                    {section.items.map((item) => (
                      <div key={item.id} className={`rounded-2xl border p-6 ${tone.card}`}>
                        <div className="flex items-center justify-between gap-2">
                          {item.tag && (
                            <span className="text-[11px] font-extrabold uppercase tracking-widest text-rose-600">
                              {item.tag}
                            </span>
                          )}
                          <TrendingDown className="size-4 text-rose-500 shrink-0" />
                        </div>
                        <h3 className={`mt-2.5 font-display text-lg font-extrabold ${tone.heading}`}>
                          {item.title}
                        </h3>
                        <p className={`mt-2 text-sm leading-relaxed ${tone.body}`}>
                          {item.description}
                        </p>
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
                className={`${attrs.className} ${tone.wrapper} border-y ${tone.border} py-16 sm:py-24`}
              >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="mx-auto max-w-3xl text-center">
                    {section.badge && (
                      <p
                        className="text-[11px] font-extrabold uppercase tracking-[0.14em]"
                        style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                      >
                        {section.badge}
                      </p>
                    )}
                    <h2 className={`mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl ${tone.heading}`}>
                      {renderHighlightedHeading(section.heading, section.highlight, tone.isDark ? "#c4b5fd" : accentHex)}
                    </h2>
                    {section.subheading && (
                      <p className={`mt-3 text-sm leading-relaxed sm:text-base ${tone.body}`}>
                        {section.subheading}
                      </p>
                    )}
                  </div>

                  <div className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {section.items.map((item, idx) => {
                      const Icon = getModuleIcon(idx);
                      const isHi = Boolean(item.highlighted);
                      return (
                        <div
                          key={item.id}
                          className={`flex flex-col rounded-2xl border p-6 transition hover:-translate-y-0.5 ${
                            isHi
                              ? "border-espresso bg-[#1e1b4b] text-white shadow-xl"
                              : tone.card
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div
                              className="flex size-11 shrink-0 items-center justify-center rounded-xl shadow-sm"
                              style={{
                                backgroundColor: isHi ? accentHex : `${accentHex}14`,
                                color: isHi ? "#ffffff" : accentHex,
                              }}
                            >
                              <Icon className="size-5" />
                            </div>
                            {item.tag && (
                              <span
                                className="text-[10px] font-extrabold uppercase tracking-[0.14em]"
                                style={{ color: isHi ? "#c4b5fd" : accentHex }}
                              >
                                {item.tag}
                              </span>
                            )}
                          </div>
                          <h3
                            className={`mt-4 font-display text-xl font-extrabold ${
                              isHi ? "text-white" : tone.heading
                            }`}
                          >
                            {item.title}
                          </h3>
                          {item.subtitle && (
                            <p
                              className={`mt-0.5 text-xs font-bold ${
                                isHi ? "text-indigo-200" : "text-primary"
                              }`}
                            >
                              {item.subtitle}
                            </p>
                          )}
                          <p
                            className={`mt-3 text-sm leading-relaxed ${
                              isHi ? "text-indigo-100/90" : tone.body
                            }`}
                          >
                            {item.description}
                          </p>
                          {item.bullets && item.bullets.length > 0 && (
                            <ul
                              className={`mt-5 space-y-2 border-t pt-4 text-xs font-semibold ${
                                isHi ? "border-white/15" : "border-espresso/10"
                              }`}
                            >
                              {item.bullets.map((b, bi) => (
                                <li key={`${item.id}-b-${bi}`} className="flex items-start gap-2">
                                  <Check
                                    className={`mt-0.5 size-3.5 shrink-0 ${
                                      isHi ? "text-emerald-300" : "text-emerald-600"
                                    }`}
                                  />
                                  <span className={isHi ? "text-indigo-50" : "text-foreground/85"}>
                                    {b}
                                  </span>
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
                className={`${attrs.className} ${tone.wrapper} py-16 sm:py-22`}
              >
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                  <div className="mx-auto max-w-2xl text-center">
                    {section.badge && (
                      <p
                        className="text-[11px] font-extrabold uppercase tracking-[0.14em]"
                        style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                      >
                        {section.badge}
                      </p>
                    )}
                    <h2 className={`mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-4xl ${tone.heading}`}>
                      {renderHighlightedHeading(section.heading, section.highlight, tone.isDark ? "#c4b5fd" : accentHex)}
                    </h2>
                    {section.subheading && (
                      <p className={`mt-3 text-sm sm:text-base ${tone.body}`}>{section.subheading}</p>
                    )}
                  </div>

                  {rows.length > 0 && (
                    <>
                      {/* Desktop / Tablet comparison table */}
                      <div className={`mt-10 hidden overflow-hidden rounded-3xl border sm:block ${tone.border} shadow-xl`}>
                        <div
                          className={`grid grid-cols-3 px-6 py-4 text-xs font-extrabold uppercase tracking-wider ${
                            tone.isDark ? "bg-white/10" : "bg-espresso text-white"
                          }`}
                        >
                          <div className="text-indigo-200">What Matters</div>
                          <div className="text-center text-rose-300">3rd-Party Apps</div>
                          <div className="text-center text-emerald-300">{g.brandName}</div>
                        </div>
                        <div className={`divide-y ${tone.isDark ? "divide-white/10 bg-white/[0.04]" : "divide-border bg-white"}`}>
                          {rows.map((r) => (
                            <div
                              key={r.id}
                              className="grid grid-cols-3 items-center gap-3 px-6 py-4 text-sm"
                            >
                              <div className={`font-bold ${tone.heading}`}>{r.feature}</div>
                              <div className={`text-center font-medium ${tone.isDark ? "text-rose-200/90" : "text-rose-600"}`}>
                                {r.others}
                              </div>
                              <div className={`text-center font-extrabold ${tone.isDark ? "text-emerald-300" : "text-emerald-600"}`}>
                                {r.ours}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Mobile stacked comparison cards for crisp legibility */}
                      <div className="mt-8 space-y-3 sm:hidden">
                        {rows.map((r) => (
                          <div
                            key={r.id}
                            className={`rounded-2xl border p-4 space-y-2.5 ${tone.card}`}
                          >
                            <div className={`text-sm font-extrabold ${tone.heading}`}>{r.feature}</div>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div className={`rounded-xl p-2.5 ${tone.isDark ? "bg-rose-500/10" : "bg-rose-50"}`}>
                                <div className={`text-[10px] font-bold uppercase ${tone.isDark ? "text-rose-300" : "text-rose-600"}`}>
                                  3rd-Party Apps
                                </div>
                                <div className={`mt-0.5 font-semibold ${tone.isDark ? "text-rose-100" : "text-rose-700"}`}>
                                  {r.others}
                                </div>
                              </div>
                              <div className={`rounded-xl p-2.5 ${tone.isDark ? "bg-emerald-500/10" : "bg-emerald-50"}`}>
                                <div className={`text-[10px] font-bold uppercase ${tone.isDark ? "text-emerald-300" : "text-emerald-700"}`}>
                                  {g.brandName}
                                </div>
                                <div className={`mt-0.5 font-extrabold ${tone.isDark ? "text-emerald-200" : "text-emerald-700"}`}>
                                  {r.ours}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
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
                      <p
                        className="text-[11px] font-extrabold uppercase tracking-[0.14em]"
                        style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                      >
                        {section.badge}
                      </p>
                    )}
                    <h2 className={`mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-4xl ${tone.heading}`}>
                      {renderHighlightedHeading(section.heading, section.highlight, tone.isDark ? "#c4b5fd" : accentHex)}
                    </h2>
                    {section.subheading && (
                      <p className={`mt-3 text-sm sm:text-base ${tone.body}`}>{section.subheading}</p>
                    )}
                  </div>

                  <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4 sm:gap-5">
                    {section.items.map((item, idx) => (
                      <div key={item.id} className={`rounded-2xl border p-6 ${tone.card}`}>
                        <span
                          className="text-xs font-black uppercase tracking-widest"
                          style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                        >
                          {item.tag || `STEP 0${idx + 1}`}
                        </span>
                        <h3 className={`mt-3 font-display text-lg font-extrabold ${tone.heading}`}>
                          {item.title}
                        </h3>
                        <p className={`mt-2 text-sm leading-relaxed ${tone.body}`}>
                          {item.description}
                        </p>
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
                className={`${attrs.className} ${tone.wrapper} border-y ${tone.border} py-16 sm:py-24`}
              >
                <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                  <div className="mx-auto max-w-2xl text-center">
                    {section.badge && (
                      <p
                        className="text-[11px] font-extrabold uppercase tracking-[0.14em]"
                        style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                      >
                        {section.badge}
                      </p>
                    )}
                    <h2 className={`mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-4xl ${tone.heading}`}>
                      {renderHighlightedHeading(section.heading, section.highlight, tone.isDark ? "#c4b5fd" : accentHex)}
                    </h2>
                    {section.subheading && (
                      <p className={`mt-3 text-sm sm:text-base ${tone.body}`}>{section.subheading}</p>
                    )}
                  </div>

                  <div className="mt-12 grid gap-6 lg:grid-cols-2">
                    {section.items.map((item) => {
                      const isHi = Boolean(item.highlighted);
                      return (
                        <div
                          key={item.id}
                          className={`flex flex-col rounded-3xl border p-6 sm:p-8 ${
                            isHi
                              ? "border-primary/40 bg-white shadow-[0_24px_60px_-24px_rgba(124,58,237,0.28)] ring-1 ring-primary/20"
                              : tone.card
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              className="text-xs font-extrabold uppercase tracking-widest"
                              style={{ color: accentHex }}
                            >
                              {item.tag || "PLAN"}
                            </span>
                            {isHi && (
                              <span className="rounded-full bg-primary/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-primary">
                                Most Popular
                              </span>
                            )}
                          </div>
                          <h3 className={`mt-3 font-display text-2xl font-extrabold ${isHi ? "text-espresso" : tone.heading}`}>
                            {item.title}
                          </h3>
                          {item.metric && (
                            <p
                              className="mt-2 font-display text-3xl font-black"
                              style={{ color: accentHex }}
                            >
                              {item.metric}
                            </p>
                          )}
                          {item.subtitle && (
                            <p className={`mt-1 text-xs font-semibold ${isHi ? "text-muted-foreground" : tone.muted}`}>
                              {item.subtitle}
                            </p>
                          )}
                          <p className={`mt-4 text-sm leading-relaxed ${isHi ? "text-muted-foreground" : tone.body}`}>
                            {item.description}
                          </p>
                          {item.bullets && item.bullets.length > 0 && (
                            <ul className={`mt-6 space-y-2.5 border-t pt-5 text-sm ${isHi ? "border-border" : tone.divider}`}>
                              {item.bullets.map((b, bi) => (
                                <li key={`${item.id}-pb-${bi}`} className="flex items-start gap-2.5">
                                  <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                                  <span className={isHi ? "text-foreground/85" : tone.body}>{b}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                          <a
                            href="#demo-form"
                            className="mt-8 inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 text-sm font-extrabold text-white shadow-md transition hover:brightness-110"
                            style={{ backgroundColor: isHi ? accentHex : "#1e1b4b" }}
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
                      <p
                        className="text-[11px] font-extrabold uppercase tracking-[0.14em]"
                        style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                      >
                        {section.badge}
                      </p>
                    )}
                    <h2 className={`mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-4xl ${tone.heading}`}>
                      {renderHighlightedHeading(section.heading, section.highlight, tone.isDark ? "#c4b5fd" : accentHex)}
                    </h2>
                  </div>
                  <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {section.items.map((item) => (
                      <div key={item.id} className={`rounded-2xl border p-6 ${tone.card}`}>
                        {item.metric && (
                          <p className={`text-xs font-extrabold uppercase tracking-wider ${tone.isDark ? "text-emerald-300" : "text-emerald-600"}`}>
                            {item.metric}
                          </p>
                        )}
                        <p className={`mt-3 text-sm leading-relaxed ${tone.body}`}>
                          &ldquo;{item.description}&rdquo;
                        </p>
                        <div className="mt-5 flex items-center gap-2.5">
                          <div
                            className="flex size-9 shrink-0 items-center justify-center rounded-full"
                            style={{ backgroundColor: `${accentHex}18`, color: tone.isDark ? "#c4b5fd" : accentHex }}
                          >
                            <Store className="size-4" />
                          </div>
                          <div>
                            <div className={`text-xs font-extrabold ${tone.heading}`}>
                              {item.title}
                            </div>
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
                      <p
                        className="text-[11px] font-extrabold uppercase tracking-[0.14em]"
                        style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                      >
                        {section.badge}
                      </p>
                    )}
                    <h2 className={`mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-4xl ${tone.heading}`}>
                      {renderHighlightedHeading(section.heading, section.highlight, tone.isDark ? "#c4b5fd" : accentHex)}
                    </h2>
                  </div>
                  <div className="mt-10 space-y-3">
                    {section.items.map((item) => {
                      const isOpen = openFaqId === item.id;
                      return (
                        <div key={item.id} className={`overflow-hidden rounded-2xl border ${tone.card}`}>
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
                              className={`size-4 shrink-0 transition-transform ${
                                isOpen ? "rotate-180 text-primary" : ""
                              }`}
                            />
                          </button>
                          {isOpen && (
                            <div
                              className={`border-t px-5 py-4 text-sm leading-relaxed ${tone.divider} ${tone.body}`}
                            >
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
                      <p
                        className="text-[11px] font-extrabold uppercase tracking-[0.14em]"
                        style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                      >
                        {section.badge}
                      </p>
                    )}
                    <h2 className={`mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl ${tone.heading}`}>
                      {renderHighlightedHeading(section.heading, section.highlight, tone.isDark ? "#c4b5fd" : accentHex)}
                    </h2>
                    {section.subheading && (
                      <p className={`mt-4 text-sm leading-relaxed sm:text-base ${tone.body}`}>
                        {section.subheading}
                      </p>
                    )}
                    {section.body && (
                      <p className={`mt-3 text-sm font-semibold ${tone.muted}`}>{section.body}</p>
                    )}
                    <div className={`mt-6 space-y-2.5 text-sm font-semibold ${tone.isDark ? "text-indigo-100" : "text-espresso"}`}>
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className={`size-4 shrink-0 ${tone.isDark ? "text-emerald-300" : "text-emerald-600"}`} />
                        Live demo with POS, KDS, Website, Rider &amp; QR screens
                      </div>
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className={`size-4 shrink-0 ${tone.isDark ? "text-emerald-300" : "text-emerald-600"}`} />
                        Custom savings estimate for your exact branch orders
                      </div>
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2 className={`size-4 shrink-0 ${tone.isDark ? "text-emerald-300" : "text-emerald-600"}`} />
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
                  <p
                    className="text-[11px] font-extrabold uppercase tracking-[0.14em]"
                    style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                  >
                    {section.badge}
                  </p>
                )}
                <h2 className={`mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-4xl ${tone.heading}`}>
                  {renderHighlightedHeading(section.heading, section.highlight, tone.isDark ? "#c4b5fd" : accentHex)}
                </h2>
                {section.subheading && (
                  <p className={`mt-3 text-base font-medium ${tone.body}`}>{section.subheading}</p>
                )}
                {section.body && <p className={`mt-2 text-sm ${tone.muted}`}>{section.body}</p>}
                {section.primaryCtaLabel && (
                  <div className="mt-6">
                    <a
                      href={resolveHref(section.primaryCtaHref)}
                      className="inline-flex h-12 items-center gap-2 rounded-full px-7 text-sm font-extrabold text-white shadow-lg transition hover:brightness-110"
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

      {/* Standalone Frosted Glass Footer matching main website theme */}
      <footer className="border-t border-white/80 bg-white/65 py-12 text-foreground backdrop-blur-2xl">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 md:grid-cols-[1.3fr_1fr_1fr]">
            <div>
              <div className="flex items-center gap-2.5">
                <div
                  className="flex size-9 items-center justify-center rounded-xl text-white shadow-sm"
                  style={{ backgroundColor: accentHex }}
                >
                  <UtensilsCrossed className="size-4.5" />
                </div>
                <span className="font-display text-base font-extrabold tracking-tight text-espresso">
                  {g.brandName}
                </span>
              </div>
              <p className="mt-3 max-w-md text-xs leading-relaxed text-muted-foreground">
                {g.footerNote}
              </p>
            </div>

            <div className="space-y-2 text-xs">
              <div className="font-extrabold uppercase tracking-wider text-espresso">
                Quick Links
              </div>
              <div className="flex flex-col gap-1.5 pt-1 text-muted-foreground">
                {navLinks.map((lnk) => (
                  <a
                    key={lnk.href}
                    href={lnk.href}
                    className="font-semibold transition-colors hover:text-primary"
                  >
                    {lnk.label}
                  </a>
                ))}
                <a href="#demo-form" className="font-semibold transition-colors hover:text-primary">
                  Book Live Demo
                </a>
              </div>
            </div>

            <div className="space-y-2 text-xs text-muted-foreground">
              <div className="font-extrabold uppercase tracking-wider text-espresso">
                Direct Contact
              </div>
              {g.footerAddress && (
                <p className="flex items-start gap-2 pt-1">
                  <MapPin className="mt-0.5 size-3.5 shrink-0" style={{ color: accentHex }} />
                  <span>{g.footerAddress}</span>
                </p>
              )}
              {g.footerPhone && (
                <p className="flex items-center gap-2">
                  <Phone className="size-3.5 shrink-0" style={{ color: accentHex }} />
                  <a
                    href={`tel:${g.footerPhone.replace(/\s+/g, "")}`}
                    className="font-semibold hover:text-primary"
                  >
                    {g.footerPhone}
                  </a>
                </p>
              )}
              {g.footerEmail && (
                <p className="flex items-center gap-2">
                  <Mail className="size-3.5 shrink-0" style={{ color: accentHex }} />
                  <a href={`mailto:${g.footerEmail}`} className="font-semibold hover:text-primary">
                    {g.footerEmail}
                  </a>
                </p>
              )}
            </div>
          </div>

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-espresso/10 pt-6 text-[11px] text-muted-foreground">
            <p>{g.footerCopyright}</p>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="font-bold text-emerald-600 hover:underline"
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
          className="fixed bottom-4 right-4 z-50 inline-flex h-12 items-center gap-2 rounded-full bg-[#25D366] px-4 text-xs font-extrabold text-white shadow-[0_14px_30px_-8px_rgba(37,211,102,0.75)] transition hover:scale-105 hover:bg-[#1fb858] sm:bottom-5 sm:right-5 sm:h-13 sm:px-5 sm:text-sm"
        >
          <MessageCircle className="size-5" />
          <span className="hidden sm:inline">WhatsApp Demo</span>
        </a>
      )}
    </div>
  );
}
