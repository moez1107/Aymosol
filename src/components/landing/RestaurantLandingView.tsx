import {
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  ArrowRight,
  Bike,
  Calculator,
  Check,
  CheckCircle2,
  ChefHat,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Code2,
  Expand,
  ExternalLink,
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
  Store,
  TrendingDown,
  UtensilsCrossed,
  X,
} from "lucide-react";
import restroHeroBackdrop from "@/assets/images/restro_hero_backdrop_1798377033940.jpg";
import restroOrderingPos from "@/assets/images/restro_ordering_pos_1798377033736.jpg";
import restroKitchenKds from "@/assets/images/restro_kitchen_kds_1798377034680.jpg";
import restroRiderDelivery from "@/assets/images/restro_rider_delivery_1798377035093.jpg";
import restroDineinQr from "@/assets/images/restro_dinein_qr_1798377033858.jpg";
import {
  type LandingPageConfig,
  type LandingSection,
  type SectionBgTone,
} from "@/lib/landing-page-helpers";
import { getStoredAttribution } from "@/lib/attribution";
import { useBrandSettings } from "@/lib/seo-store";
import { useSiteSettings } from "@/lib/site-settings";
import { HeroBackgroundVideo } from "@/components/hero/HeroBackgroundVideo";
import { toast } from "sonner";

interface RestaurantLandingViewProps {
  config: LandingPageConfig;
  previewMode?: boolean;
  onSelectSection?: (sectionId: string) => void;
  activeSectionId?: string | null;
}

const STATION_VISUALS = [
  {
    id: "vis-pos",
    src: restroOrderingPos,
    label: "Direct Ordering & POS",
    caption: "Counter billing + branded mobile ordering synced live",
    alt: "Modern restaurant counter with tablet POS terminal and smartphone food ordering app",
  },
  {
    id: "vis-kds",
    src: restroKitchenKds,
    label: "Kitchen Display (KDS)",
    caption: "Paperless tickets routed straight to grill, fry & bar",
    alt: "Chef plating food beneath a glowing digital kitchen display monitor",
  },
  {
    id: "vis-rider",
    src: restroRiderDelivery,
    label: "In-House Rider App",
    caption: "Own fleet dispatch with live route & COD tracking",
    alt: "Restaurant delivery rider checking smartphone route beside insulated bag at dusk",
  },
  {
    id: "vis-qr",
    src: restroDineinQr,
    label: "Dine-In QR Ordering",
    caption: "Guests scan at the table and send orders instantly",
    alt: "Restaurant diner scanning a matte black QR menu stand at a sunlit wooden table",
  },
];

const PIZZA_KING_URL = "https://pizza-king-swart.vercel.app";
const PIZZA_KING_WALKTHROUGH_VIDEO =
  "/assets/aistudio/lv_0_20261230142634__1___1__b600d00b.mp4";

const WALKTHROUGH_STEPS = [
  {
    time: "00:00",
    title: "Browse Menu & Customize Pizza",
    desc: "Search dishes, pick crust (Pan, Stuffed, Crown), add toppings & dips live.",
  },
  {
    time: "00:03",
    title: "GPS Pin & Zero-Account Checkout",
    desc: "Auto-detect delivery pin on map, check free-zone eligibility, pay COD or WhatsApp.",
  },
  {
    time: "00:11",
    title: "Instant Invoice PDF & Live Tracker",
    desc: "Customer downloads PDF receipt and watches Order Placed → Delivered stages.",
  },
  {
    time: "00:14",
    title: "Real-Time Admin Order Sync",
    desc: "New order lands instantly inside Admin Dashboard (13 Orders · Rs. 31,780).",
  },
  {
    time: "00:19",
    title: "One-Tap Status & Rider Control",
    desc: "Switch confirmed → delivered and manage rider assignments from mobile or desktop.",
  },
];

interface PizzaKingScreen {
  id: string;
  label: string;
  title: string;
  countLabel: string;
  routeLabel: string;
  image: string;
  imageAlt: string;
  summary: string;
  features: string[];
  href: string;
  ctaLabel: string;
  spanClass: string;
}

const PIZZA_KING_PORTALS: PizzaKingScreen[] = [
  {
    id: "admin",
    label: "Admin",
    title: "Owner Admin Dashboard & Revenue Analytics",
    countLabel: "Live KPI Command Center",
    routeLabel: "pizza-king-swart.vercel.app/admin",
    image: "/assets/aistudio/image_903768f4.png",
    imageAlt: "Real Pizza King Admin Dashboard showing total orders, Rs. 29,490 revenue, 108 menu items, 7-day bar chart and order status donut chart",
    summary:
      "Track every order, 7-day revenue, active deals, menu catalog (108+ items), riders, pending tickets, and order status distribution from one clean owner dashboard.",
    features: [
      "Real-time revenue & pending order KPI cards",
      "7-day revenue bar chart & delivery status donut",
      "Full Menu, Crusts, Toppings, Deals & Coupons CRUD",
      "Customers, Riders, Reviews & Settings control",
    ],
    href: `${PIZZA_KING_URL}/admin/login`,
    ctaLabel: "Open Live Admin Demo",
    spanClass: "sm:col-span-2 lg:col-span-7",
  },
  {
    id: "pos",
    label: "POS Terminal",
    title: "Fast Cloud POS Counter Billing",
    countLabel: "Barcode Scan + Live Cart",
    routeLabel: "pizza-king-swart.vercel.app/pos",
    image: "/assets/aistudio/image_583ac3fc.png",
    imageAlt: "Real Pizza King POS Terminal screen with category filters, menu grid, barcode scan button, live cart, discount, cash received and charge total",
    summary:
      "Punch walk-in, takeaway, and delivery orders in seconds with instant category tabs, item search/barcode scan, custom discounts, cash received calculation, and 1-tap charge.",
    features: [
      "Takeaway, Dine-In & Delivery billing in one screen",
      "Category pills, quick search & barcode Scan button",
      "Live cart quantities, discounts & cash change math",
      "Synced tabs: Tables, Orders, Kitchen, Cash Shift & Reports",
    ],
    href: `${PIZZA_KING_URL}/pos/login`,
    ctaLabel: "Open Live POS Demo",
    spanClass: "sm:col-span-2 lg:col-span-5",
  },
  {
    id: "qr",
    label: "Dine-In QR",
    title: "Contactless Table QR Frame Generator",
    countLabel: "Bulk Print Ready",
    routeLabel: "pizza-king-swart.vercel.app/admin/dine-in",
    image: "/assets/aistudio/image_8f3ffff8.png",
    imageAlt: "Real Dine-in and QR table ordering manager showing Royal, Classic, Minimal and custom frame styles with printable Table 1 to 5 QR cards",
    summary:
      "Generate unique printable QR stands for every dining table in seconds. Choose Royal, Classic, Minimal, or upload your own branded frame and print all tables with one click.",
    features: [
      "Royal, Classic, Minimal & custom uploaded QR frames",
      "Editable headline & tagline synced across every table",
      "Add 10+ tables at once with unique scannable codes",
      "One-click Print All QR ready for table tents",
    ],
    href: `${PIZZA_KING_URL}/`,
    ctaLabel: "Explore Live Storefront",
    spanClass: "lg:col-span-4",
  },
  {
    id: "zones",
    label: "Delivery Map",
    title: "Interactive Delivery Zones & Radius Pricing",
    countLabel: "OpenStreetMap Geofencing",
    routeLabel: "pizza-king-swart.vercel.app/admin/delivery-zones",
    image: "/assets/aistudio/image_70ddd5b7.png",
    imageAlt: "Real interactive Leaflet delivery zone map with 5 km free-delivery radius pin, coordinates, base delivery charges and extra area surcharges",
    summary:
      "Draw your exact delivery radius directly on an interactive map. Set free-delivery distance, base fee, coordinates, and extra neighborhood zones with custom surcharges.",
    features: [
      "Drag-pin interactive map with live radius slider",
      "Free-delivery radius + custom base charge rules",
      "Extra delivery areas with per-zone fee overrides",
      "Auto-blocks out-of-range checkout errors",
    ],
    href: `${PIZZA_KING_URL}/admin/login`,
    ctaLabel: "Inspect Zones Demo",
    spanClass: "lg:col-span-5",
  },
  {
    id: "wallet",
    label: "Rider Wallet",
    title: "Rider Wallet & Payout Ledger",
    countLabel: "Transparent Fleet Pay",
    routeLabel: "pizza-king-swart.vercel.app/rider/wallet",
    image: "/assets/aistudio/image_3e25267d.png",
    imageAlt: "Real Pizza King Rider Wallet screen showing available balance, Request Payout button, total earned, total paid out and payout history",
    summary:
      "Keep riders accountable and motivated with live available balance tracking, one-tap payout requests, lifetime earnings, and a complete payout history audit trail.",
    features: [
      "Clear available balance & minimum payout indicator",
      "In-app Request Payout button for fleet riders",
      "Total Earned vs Total Paid Out ledger cards",
      "Zero manual WhatsApp/notebook settlement disputes",
    ],
    href: `${PIZZA_KING_URL}/rider/login`,
    ctaLabel: "Open Rider Demo",
    spanClass: "lg:col-span-3",
  },
  {
    id: "rider",
    label: "Rider App",
    title: "Dedicated In-House Rider Dashboard",
    countLabel: "GPS + 18 Rider Tools",
    routeLabel: "pizza-king-swart.vercel.app/rider",
    image: "/assets/aistudio/image_f34b9f15.png",
    imageAlt: "Real Pizza King Rider App Dashboard with GPS status, active orders, delivered today, weekly earnings, 7-day summary and full rider sidebar",
    summary:
      "Equip your own delivery riders with a dedicated mobile-friendly portal showing live GPS status, active queue, daily deliveries, weekly earnings, live route map, and chat support.",
    features: [
      "GPS active/idle indicator & instant order queue",
      "Delivered Today, This Week & Weekly Earnings cards",
      "Sidebar for Live Map, Schedule, Reviews & Chat",
      "Complete 7-day rider performance summary",
    ],
    href: `${PIZZA_KING_URL}/rider/login`,
    ctaLabel: "Open Rider Portal Demo",
    spanClass: "lg:col-span-6",
  },
  {
    id: "kds",
    label: "Kitchen KDS",
    title: "Paperless Kitchen Display System (KDS)",
    countLabel: "Live Prep Timers",
    routeLabel: "pizza-king-swart.vercel.app/pos/kitchen",
    image: "/assets/aistudio/image_05507d51.png",
    imageAlt: "Real Pizza King Kitchen Display System screen displaying pending delivery tickets with elapsed timers and one-tap Start cooking buttons",
    summary:
      "Every online, POS, and QR table order lands instantly on the kitchen screen with order type, items, elapsed timer, and a single bold Start Cooking trigger.",
    features: [
      "Zero lost paper chits during peak dinner rush",
      "Live elapsed order timers & pending badges",
      "One-tap Start Cooking status synced to tracking",
      "Connected seamlessly with POS & Cashier shifts",
    ],
    href: `${PIZZA_KING_URL}/pos/login`,
    ctaLabel: "Open KDS Demo",
    spanClass: "lg:col-span-6",
  },
];

function LiveCaseStudyShowcase({ accentHex }: { accentHex: string }) {
  const [activeTabId, setActiveTabId] = useState<string>("admin");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const activePortal =
    PIZZA_KING_PORTALS.find((p) => p.id === activeTabId) ?? PIZZA_KING_PORTALS[0]!;
  const activeIdx = PIZZA_KING_PORTALS.findIndex((p) => p.id === activePortal.id);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIndex(null);
      if (e.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev + 1) % PIZZA_KING_PORTALS.length,
        );
      }
      if (e.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : (prev - 1 + PIZZA_KING_PORTALS.length) % PIZZA_KING_PORTALS.length,
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightboxIndex]);

  const lightboxItem =
    lightboxIndex !== null ? PIZZA_KING_PORTALS[lightboxIndex] ?? null : null;

  return (
    <section
      id="live-demo"
      className="relative scroll-mt-24 border-b border-espresso/10 bg-gradient-to-b from-white/70 via-[#faf7f2]/80 to-white/70 py-16 sm:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Open-Source Live Demo Strip */}
        <div className="mb-10 flex flex-col items-start justify-between gap-4 rounded-3xl border border-emerald-500/25 bg-gradient-to-r from-emerald-50 via-white to-orange-50/70 p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
              <span className="inline-flex size-2 rounded-full bg-emerald-500 animate-pulse" />
              <Code2 className="size-3.5" />
              <span>Live Open-Source Demo · Free to Explore</span>
            </div>
            <h2 className="font-display text-xl font-extrabold text-espresso sm:text-2xl">
              Test the Real 5-in-1 System Live at{" "}
              <a
                href={PIZZA_KING_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="underline decoration-2 underline-offset-4 transition hover:opacity-80"
                style={{ color: accentHex }}
              >
                pizza-king-swart.vercel.app
              </a>
            </h2>
            <p className="text-xs text-muted-foreground sm:text-sm">
              Zero mockups — every screenshot below is captured straight from our live, open-source Restaurant OS build.
            </p>
          </div>
          <div className="flex w-full shrink-0 flex-col gap-2 sm:w-auto sm:flex-row">
            <a
              href={PIZZA_KING_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center justify-center gap-2 whitespace-nowrap rounded-full px-5 text-xs font-extrabold text-white shadow-md transition hover:brightness-110"
              style={{ backgroundColor: accentHex }}
            >
              Launch Open-Source Demo
              <ExternalLink className="size-3.5" />
            </a>
            <a
              href="#demo-form"
              className="inline-flex h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-espresso/15 bg-white px-5 text-xs font-bold text-espresso transition hover:border-primary/40"
            >
              Get For My Brand
              <ArrowRight className="size-3.5" />
            </a>
          </div>
        </div>

        {/* Main Interactive Portal Explorer */}
        <div className="grid items-stretch gap-8 lg:grid-cols-[0.82fr_1.18fr] lg:gap-10">
          {/* Left Column: Summary + Stats */}
          <div className="flex flex-col justify-center">
            <p className="text-xs font-bold uppercase tracking-wider" style={{ color: accentHex }}>
              7 Real Working Screens · Open-Source Stack
            </p>
            <h3 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-espresso sm:text-4xl">
              Explore every portal before you{" "}
              <span style={{ color: accentHex }}>book a demo</span>.
            </h3>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Built as an installable Progressive Web App (PWA) connecting online ordering,
              counter POS, paperless kitchen display, dine-in QR stands, OpenStreetMap delivery
              zones, and your own rider fleet + wallet ledger — with zero monthly commission.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-3">
              {[
                { val: "7", label: "Real Live Dashboards" },
                { val: "108+", label: "Menu Items & Deals" },
                { val: "5 km+", label: "Map Radius Geofencing" },
                { val: "0%", label: "Order Commission" },
              ].map((stat) => (
                <div key={stat.label} className="ios-glass-card rounded-2xl p-4">
                  <div
                    className="font-display text-2xl font-black tabular-nums"
                    style={{ color: accentHex }}
                  >
                    {stat.val}
                  </div>
                  <div className="mt-0.5 text-xs font-bold text-espresso/80">{stat.label}</div>
                </div>
              ))}
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <a
                href={activePortal.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-espresso px-5 text-xs font-extrabold text-white shadow-sm transition hover:bg-cocoa"
              >
                {activePortal.ctaLabel}
                <ExternalLink className="size-3.5" />
              </a>
              <button
                type="button"
                onClick={() => setLightboxIndex(activeIdx >= 0 ? activeIdx : 0)}
                className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-espresso/15 bg-white px-5 text-xs font-bold text-espresso transition hover:border-primary/40"
              >
                <Expand className="size-3.5" />
                Zoom Full Screen
              </button>
            </div>
          </div>

          {/* Right Column: Browser-Framed Real Screenshot Explorer */}
          <div className="ios-glass-panel flex flex-col overflow-hidden rounded-3xl p-3 sm:p-5">
            <div
              role="tablist"
              aria-label="Explore real Pizza King screens"
              className="flex gap-1.5 overflow-x-auto rounded-2xl bg-espresso/[0.06] p-1.5"
            >
              {PIZZA_KING_PORTALS.map((portal) => {
                const isActive = portal.id === activePortal.id;
                return (
                  <button
                    key={portal.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTabId(portal.id)}
                    className={`shrink-0 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-extrabold transition ${
                      isActive
                        ? "bg-white text-espresso shadow-sm"
                        : "text-espresso/70 hover:text-espresso"
                    }`}
                  >
                    {portal.label}
                  </button>
                );
              })}
            </div>

            {/* Browser Mockup Frame */}
            <div className="mt-4 overflow-hidden rounded-2xl border border-espresso/15 bg-white shadow-lg">
              <div className="flex items-center justify-between gap-2 border-b border-espresso/10 bg-[#f5f3ef] px-3.5 py-2">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="size-2.5 rounded-full bg-red-400" />
                  <span className="size-2.5 rounded-full bg-amber-400" />
                  <span className="size-2.5 rounded-full bg-emerald-400" />
                </div>
                <span className="truncate rounded-md bg-white px-2.5 py-0.5 text-[10px] font-semibold text-espresso/70 shadow-2xs">
                  {activePortal.routeLabel}
                </span>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(activeIdx >= 0 ? activeIdx : 0)}
                  aria-label="Inspect screenshot full screen"
                  className="inline-flex size-6 items-center justify-center rounded-md text-espresso/70 hover:bg-espresso/10 hover:text-espresso"
                >
                  <Expand className="size-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setLightboxIndex(activeIdx >= 0 ? activeIdx : 0)}
                className="group relative block w-full overflow-hidden bg-[#faf7f2] text-left"
              >
                <img
                  src={activePortal.image}
                  alt={activePortal.imageAlt}
                  loading="eager"
                  className="aspect-[16/9] w-full object-cover object-top transition duration-500 group-hover:scale-[1.02]"
                />
                <span className="pointer-events-none absolute bottom-3 right-3 inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1 text-[11px] font-bold text-white opacity-90 backdrop-blur-xs transition group-hover:bg-black">
                  <Expand className="size-3" /> Tap to zoom
                </span>
              </button>

              <div className="p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-display text-base font-extrabold text-espresso sm:text-lg">
                    {activePortal.title}
                  </h4>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white"
                    style={{ backgroundColor: accentHex }}
                  >
                    {activePortal.countLabel}
                  </span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  {activePortal.summary}
                </p>
                <ul className="mt-3.5 grid gap-2 text-xs font-semibold text-foreground/90 sm:grid-cols-2">
                  {activePortal.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 size-3.5 shrink-0 text-emerald-600" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Live 25s Mobile End-to-End Walkthrough Spotlight */}
        <div className="mt-12 overflow-hidden rounded-3xl border border-espresso/12 bg-gradient-to-br from-[#17153b] via-[#1e1b4b] to-[#2e1065] p-6 text-white shadow-xl sm:p-8 lg:p-10">
          <div className="grid items-center gap-8 lg:grid-cols-[0.72fr_1.28fr] lg:gap-12">
            {/* Crisp Vertical 9:16 Mobile Screen Recording */}
            <div className="mx-auto w-full max-w-[270px] sm:max-w-[285px]">
              <div className="overflow-hidden rounded-[2.2rem] border-[6px] border-white/15 bg-black shadow-[0_32px_70px_-18px_rgba(0,0,0,0.8)]">
                <div className="flex items-center justify-center bg-black py-2" aria-hidden="true">
                  <span className="h-1.5 w-16 rounded-full bg-white/20" />
                </div>
                <div className="relative aspect-[9/19.2] w-full overflow-hidden bg-black">
                  <video
                    src={PIZZA_KING_WALKTHROUGH_VIDEO}
                    poster="/assets/aistudio/image_903768f4.png"
                    controls
                    autoPlay
                    muted
                    loop
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              </div>
              <p className="mt-3 text-center text-[11px] font-semibold text-indigo-200/80">
                Real mobile recording · 1.7 MB fast load
              </p>
            </div>

            {/* Step-by-Step Breakdown of the Real Flow */}
            <div className="min-w-0">
              <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-300">
                <span className="size-2 rounded-full bg-emerald-400 animate-pulse" />
                Live Customer-to-Admin Walkthrough
              </div>
              <h3 className="mt-3 font-display text-2xl font-extrabold leading-tight text-white sm:text-3xl">
                Watch a Real Order Travel From Phone to Admin in 25 Seconds
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-indigo-100/85 sm:text-base">
                Recorded directly on a smartphone using our live{" "}
                <strong className="text-white">open-source</strong> build — no CGI, no Figma
                mockups. Every screen below runs in real time.
              </p>

              <div className="mt-6 grid gap-3 sm:grid-cols-2">
                {WALKTHROUGH_STEPS.map((step) => (
                  <div
                    key={step.time}
                    className="rounded-2xl border border-white/12 bg-white/[0.06] p-3.5 backdrop-blur-xs"
                  >
                    <div className="flex items-center gap-2">
                      <span className="rounded-md bg-white/15 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-300">
                        {step.time}
                      </span>
                      <span className="font-display text-xs font-extrabold text-white sm:text-sm">
                        {step.title}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-indigo-100/80">{step.desc}</p>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-3">
                <a
                  href={PIZZA_KING_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-full px-6 text-xs font-extrabold text-white shadow-lg transition hover:brightness-110"
                  style={{ backgroundColor: accentHex }}
                >
                  Try This Flow Live
                  <ExternalLink className="size-3.5" />
                </a>
                <a
                  href="#demo-form"
                  className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-6 text-xs font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
                >
                  Build This For My Restaurant
                  <ArrowRight className="size-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Full Responsive 7-Screen Bento Collage Gallery */}
        <div className="mt-14 sm:mt-16">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[11px] font-extrabold uppercase tracking-widest" style={{ color: accentHex }}>
                Inside the Live System · Real Screenshots Collage
              </p>
              <h3 className="mt-1 font-display text-2xl font-extrabold text-espresso sm:text-3xl">
                Every Screen Your Team Uses —{" "}
                <span style={{ color: accentHex }}>Built &amp; Ready</span>
              </h3>
            </div>
            <p className="text-xs font-medium text-muted-foreground">
              Click any screenshot to inspect full screen
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-12">
            {PIZZA_KING_PORTALS.map((screen, idx) => (
              <button
                key={screen.id}
                type="button"
                onClick={() => {
                  setActiveTabId(screen.id);
                  setLightboxIndex(idx);
                }}
                className={`group relative overflow-hidden rounded-2xl border border-espresso/12 bg-white text-left shadow-sm transition hover:-translate-y-0.5 hover:border-espresso/25 hover:shadow-xl ${screen.spanClass}`}
              >
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#faf7f2]">
                  <img
                    src={screen.image}
                    alt={screen.imageAlt}
                    loading="lazy"
                    className="h-full w-full object-cover object-top transition duration-500 group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent"
                  />
                  <span className="absolute right-3 top-3 inline-flex size-8 items-center justify-center rounded-full bg-black/55 text-white opacity-90 backdrop-blur-xs transition group-hover:scale-110 group-hover:bg-white group-hover:text-espresso">
                    <Expand className="size-3.5" />
                  </span>
                  <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                    <span className="inline-block rounded-md bg-white/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider backdrop-blur-xs">
                      {screen.label}
                    </span>
                    <div className="mt-1 font-display text-sm font-extrabold leading-snug sm:text-base">
                      {screen.title}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Full-Screen Responsive Lightbox Modal */}
      {lightboxItem && lightboxIndex !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-3 backdrop-blur-sm sm:p-6"
          onClick={() => setLightboxIndex(null)}
        >
          <div
            className="relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl bg-[#161412] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between gap-3 border-b border-white/10 px-4 py-3 text-white">
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-orange-300">
                  {lightboxIndex + 1} / {PIZZA_KING_PORTALS.length} · {lightboxItem.label} · Open-Source Live Demo
                </p>
                <h4 className="truncate font-display text-sm font-extrabold sm:text-base">
                  {lightboxItem.title}
                </h4>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <a
                  href={lightboxItem.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-extrabold text-espresso hover:bg-orange-100 sm:inline-flex"
                >
                  Open Live Demo <ExternalLink className="size-3" />
                </a>
                <button
                  type="button"
                  onClick={() => setLightboxIndex(null)}
                  aria-label="Close gallery"
                  className="inline-flex size-9 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white hover:text-black"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>

            {/* Image Stage */}
            <div className="relative flex flex-1 items-center justify-center overflow-auto bg-black p-2 sm:p-4">
              <img
                src={lightboxItem.image}
                alt={lightboxItem.imageAlt}
                className="max-h-[68vh] w-auto max-w-full rounded-lg object-contain"
              />
              <button
                type="button"
                aria-label="Previous screenshot"
                onClick={() =>
                  setLightboxIndex(
                    (lightboxIndex - 1 + PIZZA_KING_PORTALS.length) %
                      PIZZA_KING_PORTALS.length,
                  )
                }
                className="absolute left-3 top-1/2 -translate-y-1/2 inline-flex size-10 items-center justify-center rounded-full bg-white/90 text-espresso shadow-lg hover:bg-white"
              >
                <ChevronLeft className="size-5" />
              </button>
              <button
                type="button"
                aria-label="Next screenshot"
                onClick={() =>
                  setLightboxIndex((lightboxIndex + 1) % PIZZA_KING_PORTALS.length)
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex size-10 items-center justify-center rounded-full bg-white/90 text-espresso shadow-lg hover:bg-white"
              >
                <ChevronRight className="size-5" />
              </button>
            </div>

            {/* Caption Footer */}
            <div className="flex flex-col items-start justify-between gap-2 border-t border-white/10 bg-[#1e1b18] px-4 py-3 text-xs text-white/80 sm:flex-row sm:items-center">
              <p className="line-clamp-2">{lightboxItem.summary}</p>
              <a
                href={PIZZA_KING_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="shrink-0 font-bold text-orange-300 hover:underline"
              >
                {PIZZA_KING_URL} ↗
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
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
      muted: "text-indigo-200/80",
      card: "bg-white/[0.08] border-white/15 backdrop-blur-xl",
      border: "border-white/15",
      divider: "border-white/15",
      isDark: true,
    };
  }
  if (tone === "dark") {
    return {
      wrapper: "bg-[#17153b] text-white",
      heading: "text-white",
      body: "text-indigo-100/90",
      muted: "text-indigo-200/80",
      card: "bg-white/[0.08] border-white/15 backdrop-blur-xl",
      border: "border-white/15",
      divider: "border-white/15",
      isDark: true,
    };
  }
  if (tone === "amber_tint") {
    return {
      wrapper: "bg-gradient-to-b from-[#f5f3ff]/90 via-[#f2f4fd]/90 to-[#f5f3ff]/90 text-foreground",
      heading: "text-espresso",
      body: "text-muted-foreground",
      muted: "text-muted-foreground/90",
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
    muted: "text-muted-foreground/90",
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

function SafeImage({
  src,
  alt,
  className,
  fallbackTitle,
}: {
  src: string;
  alt: string;
  className: string;
  fallbackTitle?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`${className} flex flex-col items-center justify-center bg-gradient-to-br from-[#1e1b4b] via-[#312e81] to-[#6d28d9] p-4 text-center text-white/90`}
      >
        <UtensilsCrossed className="size-7 opacity-80" />
        {fallbackTitle && (
          <span className="mt-2 font-display text-xs font-bold tracking-tight">{fallbackTitle}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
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
    <div className="mt-10 rounded-3xl border border-white/15 bg-white/[0.07] p-5 shadow-2xl backdrop-blur-xl sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/15 pb-5">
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
            <p className="text-xs text-indigo-200/85">
              Slide to match your branch volume and see exact profit you keep.
            </p>
          </div>
        </div>
        <span className="text-xs font-bold text-emerald-300">
          Direct System · 0% Commission
        </span>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1.15fr_0.85fr] lg:items-center">
        <div className="space-y-6">
          <div>
            <div className="mb-2 flex items-center justify-between gap-2 text-xs sm:text-sm">
              <span className="font-semibold text-indigo-100">Monthly Delivery Orders</span>
              <span className="font-extrabold text-white tabular-nums">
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
              aria-label="Monthly Delivery Orders"
              className="h-2.5 w-full cursor-pointer appearance-none rounded-lg bg-white/15"
              style={{ accentColor: accentHex }}
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2 text-xs sm:text-sm">
              <span className="font-semibold text-indigo-100">Average Order Bill</span>
              <span className="font-extrabold text-white tabular-nums">
                {formatPkr(avgOrderValue)}
              </span>
            </div>
            <input
              type="range"
              min={500}
              max={6000}
              step={50}
              value={avgOrderValue}
              onChange={(e) => setAvgOrderValue(Number(e.target.value))}
              aria-label="Average Order Bill"
              className="h-2.5 w-full cursor-pointer appearance-none rounded-lg bg-white/15"
              style={{ accentColor: accentHex }}
            />
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between gap-2 text-xs sm:text-sm">
              <span className="font-semibold text-indigo-100">Current App Commission %</span>
              <span className="font-extrabold text-rose-300 tabular-nums">
                {commissionPct}% per order
              </span>
            </div>
            <input
              type="range"
              min={15}
              max={35}
              step={1}
              value={commissionPct}
              onChange={(e) => setCommissionPct(Number(e.target.value))}
              aria-label="Current App Commission Percentage"
              className="h-2.5 w-full cursor-pointer appearance-none rounded-lg bg-white/15"
              style={{ accentColor: accentHex }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-white/20 bg-white p-5 text-center text-espresso shadow-xl sm:p-6">
          <p className="text-xs font-bold text-muted-foreground">Estimated Direct Order Sales</p>
          <p className="mt-1 font-display text-lg font-extrabold text-espresso tabular-nums">
            {formatPkr(stats.monthlyGmv)} / mo
          </p>

          <div className="my-4 h-px bg-border" />

          <p className="text-xs font-bold text-rose-600">Lost to Commission Apps Every Month</p>
          <p className="mt-1.5 font-display text-3xl font-black tracking-tight text-espresso tabular-nums sm:text-4xl">
            {formatPkr(stats.monthlyLost)}
            <span className="text-sm font-semibold text-muted-foreground"> /mo</span>
          </p>

          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3">
            <p className="text-xs font-bold text-emerald-700">Annual Profit You Keep With Your OS</p>
            <p className="mt-1 font-display text-2xl font-black text-emerald-700 tabular-nums">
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
      <div className="rounded-3xl border border-emerald-200 bg-white p-7 text-center text-espresso shadow-2xl sm:p-8">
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
      className="space-y-4 rounded-3xl border border-white/85 bg-white/95 p-5 text-espresso shadow-2xl backdrop-blur-xl sm:p-8"
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-xs font-bold text-espresso/80">Your Full Name *</label>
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
          <label className="mb-1.5 block text-xs font-bold text-espresso/80">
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
          <label className="mb-1.5 block text-xs font-bold text-espresso/80">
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
          <label className="mb-1.5 block text-xs font-bold text-espresso/80">City *</label>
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
          <label className="mb-1.5 block text-xs font-bold text-espresso/80">Branches</label>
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
          <label className="mb-1.5 block text-xs font-bold text-espresso/80">Monthly Orders</label>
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
          <label className="mb-1.5 block text-xs font-bold text-espresso/80">Email (Optional)</label>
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
        <label className="mb-1.5 block text-xs font-bold text-espresso/80">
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

      <p className="text-center text-xs font-medium text-muted-foreground">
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
  const [isScrolled, setIsScrolled] = useState(false);
  const announcementRef = useRef<HTMLDivElement | null>(null);
  const [announcementHeight, setAnnouncementHeight] = useState(0);

  const { settings } = useSiteSettings();
  const { brand } = useBrandSettings();
  const g = config.global;
  const accentHex = /^#[0-9a-fA-F]{6}$/.test(g.accentHex) ? g.accentHex : "#7C3AED";
  const rawOverrideWa = g.whatsappNumber.replace(/\D/g, "");
  const effectiveWaRaw =
    rawOverrideWa && rawOverrideWa !== "923001234567"
      ? rawOverrideWa
      : (settings.whatsapp_number?.trim() || brand.whatsapp_number?.trim() || "").replace(/\D/g, "");
  const whatsappHref = effectiveWaRaw
    ? `https://wa.me/${effectiveWaRaw}?text=${encodeURIComponent(
        g.whatsappPrefill || "Hi! I want a live demo of the 5-in-1 Restaurant OS.",
      )}`
    : "#demo-form";
  const rawOverridePhone = g.footerPhone.trim();
  const displayFooterPhone =
    rawOverridePhone && rawOverridePhone.replace(/\D/g, "") !== "923001234567"
      ? rawOverridePhone
      : settings.phone_primary?.trim() || brand.business_phone?.trim() || "";

  const hasAnnouncement = Boolean(g.announcementEnabled && g.announcementText.trim());

  useEffect(() => {
    if (previewMode) return;
    const onScroll = () => {
      setIsScrolled(window.scrollY > 36);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [previewMode]);

  useEffect(() => {
    if (previewMode) return;
    const measure = () => {
      setAnnouncementHeight(hasAnnouncement ? (announcementRef.current?.offsetHeight ?? 0) : 0);
    };
    measure();
    window.addEventListener("resize", measure, { passive: true });
    return () => window.removeEventListener("resize", measure);
  }, [previewMode, hasAnnouncement, g.announcementText]);

  const visibleSections = config.sections.filter((s) => s.visible);

  const resolveHref = (href?: string) => {
    if (!href) return "#demo-form";
    if (href === "#whatsapp") return whatsappHref;
    return href;
  };

  const navLinks = [
    { label: "5-in-1 System", href: "#modules" },
    { label: "Live Demo", href: "#live-demo" },
    { label: "Savings", href: "#comparison" },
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

  // Pill styling applies immediately in preview mode, or once scrolled on live page
  const usePillStyle = previewMode || isScrolled;

  return (
    <div style={rootStyle} className="min-h-screen overflow-x-clip font-sans text-foreground antialiased">
      {/* Announcement Bar at top of document flow */}
      {hasAnnouncement && (
        <div
          ref={announcementRef}
          className="relative z-30 px-4 py-2 text-center text-[11px] font-bold tracking-wide text-white sm:text-xs"
          style={{
            background: `linear-gradient(90deg, #17153b 0%, ${accentHex} 50%, #17153b 100%)`,
          }}
        >
          {g.announcementText}
        </div>
      )}

      {/* Fixed Header transitioning smoothly into a Floating Pill Capsule on Scroll */}
      <header
        style={
          previewMode
            ? undefined
            : {
                top: isScrolled ? 0 : announcementHeight,
              }
        }
        className={`${
          previewMode ? "sticky top-0 px-3 pt-3 sm:px-6" : "fixed inset-x-0"
        } z-40 transition-all duration-300 ease-out ${
          !previewMode && isScrolled ? "px-3 pt-3 sm:px-6" : !previewMode ? "px-0 pt-0" : ""
        }`}
      >
        <div
          className={`mx-auto transition-all duration-300 ease-out ${
            usePillStyle
              ? "max-w-7xl rounded-full border border-white/92 bg-white/82 px-3.5 shadow-[0_18px_44px_-18px_rgba(30,27,75,0.26),0_0_0_1px_rgba(30,27,75,0.08)] backdrop-blur-2xl sm:px-5"
              : "w-full rounded-none border-b border-white/15 bg-[#17153b]/30 px-4 backdrop-blur-md sm:px-6 lg:px-8"
          }`}
        >
          <div
            className={`mx-auto flex items-center justify-between gap-4 transition-all duration-300 ease-out lg:gap-8 ${
              usePillStyle ? "h-14 sm:h-[60px]" : "h-16 max-w-7xl sm:h-[72px]"
            }`}
          >
            {/* Brand Wordmark (single-line, zero clutter) */}
            <a
              href="#top"
              className={`min-w-0 shrink-0 truncate font-display text-base font-extrabold tracking-tight whitespace-nowrap transition-colors sm:text-lg ${
                usePillStyle ? "text-espresso" : "text-white"
              }`}
            >
              {g.brandName}
            </a>

            {/* Primary Nav Links (single-line clean typography) */}
            <nav
              className="hidden items-center gap-6 lg:flex"
              aria-label="Landing navigation"
            >
              {navLinks.map((lnk) => (
                <a
                  key={lnk.href}
                  href={lnk.href}
                  className={`shrink-0 whitespace-nowrap text-[13px] font-bold transition-colors ${
                    usePillStyle
                      ? "text-espresso/85 hover:text-primary"
                      : "text-white/90 hover:text-white"
                  }`}
                >
                  {lnk.label}
                </a>
              ))}
            </nav>

            {/* Primary Actions */}
            <div className="flex shrink-0 items-center gap-2">
              <a
                href={resolveHref(g.headerCtaHref)}
                className={`hidden h-10 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-5 text-xs font-extrabold transition sm:inline-flex ${
                  usePillStyle
                    ? "bg-espresso text-white shadow-[0_8px_22px_-10px_rgba(30,27,75,0.65)] hover:bg-cocoa"
                    : "bg-white text-espresso shadow-lg hover:bg-indigo-50"
                }`}
              >
                <span>{g.headerCtaLabel || "Book Free Demo"}</span>
                <ArrowRight className="size-3.5" />
              </a>

              <a
                href={whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Chat on WhatsApp"
                className="grid size-10 shrink-0 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_6px_16px_-6px_rgba(37,211,102,0.85)] transition hover:scale-105 hover:bg-[#1fb858] lg:hidden"
              >
                <MessageCircle className="size-4.5" />
              </a>

              <button
                type="button"
                onClick={() => setMobileNavOpen((v) => !v)}
                className={`grid size-10 shrink-0 place-items-center rounded-full border transition lg:hidden ${
                  usePillStyle
                    ? "border-espresso/15 bg-white/80 text-espresso"
                    : "border-white/30 bg-white/15 text-white"
                }`}
                aria-label="Toggle navigation"
                aria-expanded={mobileNavOpen}
              >
                {mobileNavOpen ? <X className="size-4.5" /> : <Menu className="size-4.5" />}
              </button>
            </div>
          </div>
        </div>

        {/* Responsive Mobile Drawer */}
        {mobileNavOpen && (
          <div className="mx-auto mt-2 max-w-7xl px-3 sm:px-6 lg:hidden">
            <div className="rounded-2xl border border-white/90 bg-white/95 p-3 shadow-2xl backdrop-blur-2xl">
              <div className="flex flex-col gap-0.5">
                {navLinks.map((lnk) => (
                  <a
                    key={lnk.href}
                    href={lnk.href}
                    onClick={() => setMobileNavOpen(false)}
                    className="rounded-xl px-4 py-3 text-sm font-bold text-espresso transition hover:bg-primary/8 hover:text-primary"
                  >
                    {lnk.label}
                  </a>
                ))}
                <div className="mt-2 grid grid-cols-2 gap-2 border-t border-espresso/10 pt-3">
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setMobileNavOpen(false)}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-[#25D366] px-4 text-xs font-extrabold text-white"
                  >
                    <MessageCircle className="size-4" />
                    WhatsApp
                  </a>
                  <a
                    href={resolveHref(g.headerCtaHref)}
                    onClick={() => setMobileNavOpen(false)}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-full bg-espresso px-4 text-xs font-extrabold text-white"
                  >
                    <span>{g.headerCtaLabel || "Free Demo"}</span>
                    <ArrowRight className="size-3.5" />
                  </a>
                </div>
              </div>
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
                className={`${attrs.className} relative isolate overflow-hidden bg-[#17153b] text-white ${
                  previewMode
                    ? "py-12 sm:py-16 lg:py-20"
                    : "pb-16 pt-28 sm:pb-22 sm:pt-32 lg:min-h-[680px] lg:pb-24 lg:pt-36 flex items-center"
                }`}
              >
                {/* Full-Bleed Atmospheric Hero Background Image (fallback before video loads) */}
                <SafeImage
                  src={restroHeroBackdrop}
                  alt="Evening atmosphere inside a modern restaurant with open kitchen and warm lighting"
                  className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-center"
                />
                {/* Looping Live Walkthrough Video softly blended in Hero Background */}
                <HeroBackgroundVideo
                  videoUrl={section.videoUrl?.trim() || PIZZA_KING_WALKTHROUGH_VIDEO}
                  posterUrl={restroHeroBackdrop}
                  scrimClassName="hidden"
                  controlsPositionClassName="bottom-4 right-4 sm:bottom-6 sm:right-6"
                  label="Watch Live Walkthrough"
                />
                {/* Measured Deep Indigo Scrim — keeps bright mobile UI motion subtle & text WCAG AA+ crisp */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-[1]"
                  style={{
                    background: `linear-gradient(108deg, rgba(15,13,40,0.94) 0%, rgba(23,21,59,0.88) 46%, rgba(15,13,40,0.78) 100%)`,
                  }}
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 z-[1] bg-gradient-to-t from-[#17153b] via-transparent to-[#17153b]/65"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-32 left-1/4 size-[32rem] rounded-full opacity-25 blur-3xl"
                  style={{ backgroundColor: accentHex }}
                />

                <div className="relative z-10 mx-auto grid w-full max-w-7xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[1.06fr_0.94fr] lg:gap-12 lg:px-8">
                  <div className="min-w-0">
                    {section.badge && (
                      <p className="text-xs font-bold tracking-wide text-violet-200 sm:text-sm">
                        {section.badge}
                      </p>
                    )}

                    <h1 className="mt-3 max-w-2xl font-display text-[clamp(2.1rem,4.5vw,3.65rem)] font-extrabold leading-[1.06] tracking-tight text-white">
                      {renderHighlightedHeading(section.heading, section.highlight, "#c4b5fd")}
                    </h1>

                    {section.subheading && (
                      <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-indigo-100/90 sm:text-lg">
                        {section.subheading}
                      </p>
                    )}

                    <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
                      <a
                        href={resolveHref(section.primaryCtaHref)}
                        className="inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full px-7 text-sm font-extrabold text-white shadow-[0_14px_32px_-10px_rgba(124,58,237,0.75)] transition hover:brightness-110"
                        style={{ backgroundColor: accentHex }}
                      >
                        {section.primaryCtaLabel || "Get Free Live Demo"}
                        <ArrowRight className="size-4" />
                      </a>
                      {section.secondaryCtaLabel && (
                        <a
                          href={resolveHref(section.secondaryCtaHref)}
                          className="inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/30 bg-white/10 px-6 text-sm font-bold text-white backdrop-blur-md transition hover:bg-white/20"
                        >
                          {section.secondaryCtaLabel}
                        </a>
                      )}
                    </div>

                    {section.body && (
                      <p className="mt-5 flex items-center gap-2 text-xs font-semibold text-indigo-100/85">
                        <ShieldCheck className="size-4 shrink-0 text-emerald-300" />
                        <span>{section.body}</span>
                      </p>
                    )}

                    {section.items.length > 0 && (
                      <div className="mt-8 grid grid-cols-1 gap-4 border-t border-white/15 pt-6 sm:grid-cols-3">
                        {section.items.map((item) => (
                          <div key={item.id}>
                            <div className="font-display text-sm font-extrabold text-white">
                              {item.title}
                            </div>
                            <div className="mt-0.5 text-xs text-indigo-200/85">
                              {item.description}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Hero Live Mobile Walkthrough Phone Frame + Flow Callouts */}
                  <div className="relative flex min-w-0 flex-col items-center gap-5 sm:flex-row sm:justify-center lg:justify-end">
                    <div className="w-full max-w-[245px] shrink-0 overflow-hidden rounded-[2.2rem] border border-white/25 bg-white/10 p-2 shadow-[0_32px_80px_-20px_rgba(10,8,30,0.85)] backdrop-blur-xl sm:max-w-[258px]">
                      <div className="overflow-hidden rounded-[1.75rem] bg-[#0b0a1a]">
                        <div
                          className="flex items-center justify-between bg-[#0b0a1a] px-4 py-1.5 text-[10px] font-bold text-emerald-300"
                          aria-hidden="true"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            LIVE APP
                          </span>
                          <span className="h-1 w-10 rounded-full bg-white/25" />
                          <span className="text-white/60">25s</span>
                        </div>
                        <div className="relative aspect-[9/19.2] w-full overflow-hidden bg-white">
                          <video
                            src={section.videoUrl?.trim() || PIZZA_KING_WALKTHROUGH_VIDEO}
                            poster={section.imageUrl?.trim() || "/assets/aistudio/image_903768f4.png"}
                            autoPlay
                            muted
                            loop
                            playsInline
                            preload="metadata"
                            className="h-full w-full object-cover object-top"
                          />
                        </div>
                        <div className="grid grid-cols-3 divide-x divide-white/10 border-t border-white/10 bg-[#12102c] px-1.5 py-2.5 text-center">
                          <div>
                            <div className="text-[9px] font-semibold text-indigo-200/80">
                              Orders
                            </div>
                            <div className="font-display text-[11px] font-extrabold text-emerald-300">
                              0% Cut
                            </div>
                          </div>
                          <div>
                            <div className="text-[9px] font-semibold text-indigo-200/80">
                              Sync
                            </div>
                            <div className="font-display text-[11px] font-extrabold text-white">
                              Live
                            </div>
                          </div>
                          <div>
                            <div className="text-[9px] font-semibold text-indigo-200/80">
                              Demo
                            </div>
                            <div className="font-display text-[11px] font-extrabold text-violet-300">
                              Open
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="hidden w-48 shrink-0 flex-col gap-3 sm:flex">
                      {[
                        {
                          step: "01",
                          title: "Menu & Crusts",
                          desc: "Toppings, deals & instant cart",
                        },
                        {
                          step: "02",
                          title: "GPS Pin & COD",
                          desc: "Auto map pin + WhatsApp order",
                        },
                        {
                          step: "03",
                          title: "PDF & Live Admin",
                          desc: "Receipt + real-time order sync",
                        },
                      ].map((chip) => (
                        <div
                          key={chip.step}
                          className="rounded-2xl border border-white/15 bg-white/10 p-3.5 text-left backdrop-blur-md"
                        >
                          <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-300">
                            Step {chip.step}
                          </div>
                          <div className="mt-0.5 font-display text-xs font-extrabold text-white">
                            {chip.title}
                          </div>
                          <div className="mt-0.5 text-[11px] leading-snug text-indigo-100/80">
                            {chip.desc}
                          </div>
                        </div>
                      ))}
                      <a
                        href="#live-demo"
                        className="inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-4 text-[11px] font-extrabold text-white backdrop-blur-md transition hover:bg-white/25"
                      >
                        Full Demo + 7 Screens
                        <ArrowRight className="size-3.5" />
                      </a>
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
                          className="text-xs font-bold tracking-wide"
                          style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                        >
                          {section.badge}
                        </p>
                      )}
                      {section.heading && (
                        <h2
                          className={`mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-3xl ${tone.heading}`}
                        >
                          {renderHighlightedHeading(
                            section.heading,
                            section.highlight,
                            tone.isDark ? "#c4b5fd" : accentHex,
                          )}
                        </h2>
                      )}
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-3.5 sm:gap-5 lg:grid-cols-4">
                    {section.items.map((item) => (
                      <div
                        key={item.id}
                        className={`rounded-2xl border p-4 text-center sm:p-6 ${tone.card}`}
                      >
                        <div
                          className="font-display text-2xl font-black tabular-nums sm:text-3xl"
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
                        className="text-xs font-bold tracking-wide"
                        style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                      >
                        {section.badge}
                      </p>
                    )}
                    <h2
                      className={`mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-4xl ${tone.heading}`}
                    >
                      {renderHighlightedHeading(
                        section.heading,
                        section.highlight,
                        tone.isDark ? "#c4b5fd" : accentHex,
                      )}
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
                            <span className="text-xs font-bold text-rose-600">{item.tag}</span>
                          )}
                          <TrendingDown className="size-4 shrink-0 text-rose-500" />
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
              <Fragment key={section.id}>
                <section
                  id={anchorId}
                  onClick={attrs.onClick}
                  className={`${attrs.className} ${tone.wrapper} border-y ${tone.border} py-16 sm:py-24`}
                >
                <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
                  <div className="mx-auto max-w-3xl text-center">
                    {section.badge && (
                      <p
                        className="text-xs font-bold tracking-wide"
                        style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                      >
                        {section.badge}
                      </p>
                    )}
                    <h2
                      className={`mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl ${tone.heading}`}
                    >
                      {renderHighlightedHeading(
                        section.heading,
                        section.highlight,
                        tone.isDark ? "#c4b5fd" : accentHex,
                      )}
                    </h2>
                    {section.subheading && (
                      <p className={`mt-3 text-sm leading-relaxed sm:text-base ${tone.body}`}>
                        {section.subheading}
                      </p>
                    )}
                  </div>

                  {/* 4-Station Real-World Photography Showcase */}
                  <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {STATION_VISUALS.map((vis) => (
                      <figure
                        key={vis.id}
                        className="group relative overflow-hidden rounded-2xl border border-white/80 bg-[#1e1b4b] shadow-lg"
                      >
                        <SafeImage
                          src={vis.src}
                          alt={vis.alt}
                          fallbackTitle={vis.label}
                          className="aspect-[4/3] w-full object-cover transition-transform duration-300 ease-out group-hover:scale-105"
                        />
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#17153b]/90 via-[#17153b]/25 to-transparent"
                        />
                        <figcaption className="absolute inset-x-0 bottom-0 p-4 text-white">
                          <div className="font-display text-sm font-extrabold tracking-tight">
                            {vis.label}
                          </div>
                          <div className="mt-0.5 text-xs leading-snug text-indigo-100/85">
                            {vis.caption}
                          </div>
                        </figcaption>
                      </figure>
                    ))}
                  </div>

                  {/* 5-in-1 Module Cards + Highlighted Command Center */}
                  <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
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
                                className="text-xs font-bold"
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
                <LiveCaseStudyShowcase accentHex={accentHex} />
              </Fragment>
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
                        className="text-xs font-bold tracking-wide"
                        style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                      >
                        {section.badge}
                      </p>
                    )}
                    <h2
                      className={`mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-4xl ${tone.heading}`}
                    >
                      {renderHighlightedHeading(
                        section.heading,
                        section.highlight,
                        tone.isDark ? "#c4b5fd" : accentHex,
                      )}
                    </h2>
                    {section.subheading && (
                      <p className={`mt-3 text-sm sm:text-base ${tone.body}`}>{section.subheading}</p>
                    )}
                  </div>

                  {rows.length > 0 && (
                    <>
                      {/* Desktop / Tablet comparison table */}
                      <div
                        className={`mt-10 hidden overflow-hidden rounded-3xl border shadow-xl sm:block ${tone.border}`}
                      >
                        <div
                          className={`grid grid-cols-3 px-6 py-4 text-xs font-extrabold ${
                            tone.isDark ? "bg-white/10" : "bg-espresso text-white"
                          }`}
                        >
                          <div className="text-indigo-200">What Matters</div>
                          <div className="text-center text-rose-300">3rd-Party Apps</div>
                          <div className="text-center text-emerald-300">{g.brandName}</div>
                        </div>
                        <div
                          className={`divide-y ${
                            tone.isDark
                              ? "divide-white/10 bg-white/[0.04]"
                              : "divide-border bg-white"
                          }`}
                        >
                          {rows.map((r) => (
                            <div
                              key={r.id}
                              className="grid grid-cols-3 items-center gap-3 px-6 py-4 text-sm"
                            >
                              <div className={`font-bold ${tone.heading}`}>{r.feature}</div>
                              <div
                                className={`text-center font-medium tabular-nums ${
                                  tone.isDark ? "text-rose-200/90" : "text-rose-600"
                                }`}
                              >
                                {r.others}
                              </div>
                              <div
                                className={`text-center font-extrabold tabular-nums ${
                                  tone.isDark ? "text-emerald-300" : "text-emerald-600"
                                }`}
                              >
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
                            className={`space-y-2.5 rounded-2xl border p-4 ${tone.card}`}
                          >
                            <div className={`text-sm font-extrabold ${tone.heading}`}>
                              {r.feature}
                            </div>
                            <div className="grid grid-cols-2 gap-2 text-xs">
                              <div
                                className={`rounded-xl p-2.5 ${
                                  tone.isDark ? "bg-rose-500/12" : "bg-rose-50"
                                }`}
                              >
                                <div
                                  className={`text-[11px] font-bold ${
                                    tone.isDark ? "text-rose-300" : "text-rose-600"
                                  }`}
                                >
                                  3rd-Party Apps
                                </div>
                                <div
                                  className={`mt-0.5 font-semibold tabular-nums ${
                                    tone.isDark ? "text-rose-100" : "text-rose-700"
                                  }`}
                                >
                                  {r.others}
                                </div>
                              </div>
                              <div
                                className={`rounded-xl p-2.5 ${
                                  tone.isDark ? "bg-emerald-500/12" : "bg-emerald-50"
                                }`}
                              >
                                <div
                                  className={`text-[11px] font-bold ${
                                    tone.isDark ? "text-emerald-300" : "text-emerald-700"
                                  }`}
                                >
                                  {g.brandName}
                                </div>
                                <div
                                  className={`mt-0.5 font-extrabold tabular-nums ${
                                    tone.isDark ? "text-emerald-200" : "text-emerald-700"
                                  }`}
                                >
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
                        className="text-xs font-bold tracking-wide"
                        style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                      >
                        {section.badge}
                      </p>
                    )}
                    <h2
                      className={`mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-4xl ${tone.heading}`}
                    >
                      {renderHighlightedHeading(
                        section.heading,
                        section.highlight,
                        tone.isDark ? "#c4b5fd" : accentHex,
                      )}
                    </h2>
                    {section.subheading && (
                      <p className={`mt-3 text-sm sm:text-base ${tone.body}`}>{section.subheading}</p>
                    )}
                  </div>

                  <div className="mt-10 grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
                    {section.items.map((item, idx) => (
                      <div key={item.id} className={`rounded-2xl border p-6 ${tone.card}`}>
                        <span
                          className="text-xs font-bold tabular-nums"
                          style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                        >
                          {item.tag || `0${idx + 1}. Launch Step`}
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
                        className="text-xs font-bold tracking-wide"
                        style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                      >
                        {section.badge}
                      </p>
                    )}
                    <h2
                      className={`mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-4xl ${tone.heading}`}
                    >
                      {renderHighlightedHeading(
                        section.heading,
                        section.highlight,
                        tone.isDark ? "#c4b5fd" : accentHex,
                      )}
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
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
                            <span style={{ color: accentHex }}>{item.tag || "Plan"}</span>
                            {isHi && <span className="text-primary">Most Popular</span>}
                          </div>
                          <h3
                            className={`mt-3 font-display text-2xl font-extrabold ${
                              isHi ? "text-espresso" : tone.heading
                            }`}
                          >
                            {item.title}
                          </h3>
                          {item.metric && (
                            <p
                              className="mt-2 font-display text-3xl font-black tabular-nums"
                              style={{ color: accentHex }}
                            >
                              {item.metric}
                            </p>
                          )}
                          {item.subtitle && (
                            <p
                              className={`mt-1 text-xs font-semibold ${
                                isHi ? "text-muted-foreground" : tone.muted
                              }`}
                            >
                              {item.subtitle}
                            </p>
                          )}
                          <p
                            className={`mt-4 text-sm leading-relaxed ${
                              isHi ? "text-muted-foreground" : tone.body
                            }`}
                          >
                            {item.description}
                          </p>
                          {item.bullets && item.bullets.length > 0 && (
                            <ul
                              className={`mt-6 space-y-2.5 border-t pt-5 text-sm ${
                                isHi ? "border-border" : tone.divider
                              }`}
                            >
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
                        className="text-xs font-bold tracking-wide"
                        style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                      >
                        {section.badge}
                      </p>
                    )}
                    <h2
                      className={`mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-4xl ${tone.heading}`}
                    >
                      {renderHighlightedHeading(
                        section.heading,
                        section.highlight,
                        tone.isDark ? "#c4b5fd" : accentHex,
                      )}
                    </h2>
                  </div>
                  <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                    {section.items.map((item) => (
                      <div key={item.id} className={`rounded-2xl border p-6 ${tone.card}`}>
                        {item.metric && (
                          <p
                            className={`text-xs font-bold tabular-nums ${
                              tone.isDark ? "text-emerald-300" : "text-emerald-600"
                            }`}
                          >
                            {item.metric}
                          </p>
                        )}
                        <p className={`mt-3 text-sm leading-relaxed ${tone.body}`}>
                          &ldquo;{item.description}&rdquo;
                        </p>
                        <div className="mt-5 flex items-center gap-2.5">
                          <div
                            className="flex size-9 shrink-0 items-center justify-center rounded-full"
                            style={{
                              backgroundColor: `${accentHex}18`,
                              color: tone.isDark ? "#c4b5fd" : accentHex,
                            }}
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
                        className="text-xs font-bold tracking-wide"
                        style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                      >
                        {section.badge}
                      </p>
                    )}
                    <h2
                      className={`mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-4xl ${tone.heading}`}
                    >
                      {renderHighlightedHeading(
                        section.heading,
                        section.highlight,
                        tone.isDark ? "#c4b5fd" : accentHex,
                      )}
                    </h2>
                  </div>
                  <div className="mt-10 space-y-3">
                    {section.items.map((item) => {
                      const isOpen = openFaqId === item.id;
                      return (
                        <div
                          key={item.id}
                          className={`overflow-hidden rounded-2xl border ${tone.card}`}
                        >
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            onClick={(e) => {
                              e.stopPropagation();
                              setOpenFaqId(isOpen ? null : item.id);
                            }}
                            className={`flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-extrabold sm:text-base ${tone.heading}`}
                          >
                            <span>{item.title}</span>
                            <ChevronDown
                              className={`size-4 shrink-0 transition-transform duration-200 ${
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
                className={`${attrs.className} ${tone.wrapper} relative isolate overflow-hidden py-16 sm:py-24`}
              >
                {/* Atmospheric photo softly veiled beneath deep indigo scrim */}
                {tone.isDark && (
                  <>
                    <SafeImage
                      src={restroKitchenKds}
                      alt="Modern kitchen display line inside a restaurant"
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-20"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[#17153b]/95 via-[#1e1b4b]/88 to-[#312e81]/92"
                    />
                  </>
                )}

                <div className="relative z-10 mx-auto grid max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:px-8">
                  <div>
                    {section.badge && (
                      <p
                        className="text-xs font-bold tracking-wide"
                        style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                      >
                        {section.badge}
                      </p>
                    )}
                    <h2
                      className={`mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl ${tone.heading}`}
                    >
                      {renderHighlightedHeading(
                        section.heading,
                        section.highlight,
                        tone.isDark ? "#c4b5fd" : accentHex,
                      )}
                    </h2>
                    {section.subheading && (
                      <p className={`mt-4 text-sm leading-relaxed sm:text-base ${tone.body}`}>
                        {section.subheading}
                      </p>
                    )}
                    {section.body && (
                      <p className={`mt-3 text-sm font-semibold ${tone.muted}`}>{section.body}</p>
                    )}
                    <div
                      className={`mt-6 space-y-2.5 text-sm font-semibold ${
                        tone.isDark ? "text-indigo-100" : "text-espresso"
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2
                          className={`size-4 shrink-0 ${
                            tone.isDark ? "text-emerald-300" : "text-emerald-600"
                          }`}
                        />
                        Live demo with POS, KDS, Website, Rider &amp; QR screens
                      </div>
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2
                          className={`size-4 shrink-0 ${
                            tone.isDark ? "text-emerald-300" : "text-emerald-600"
                          }`}
                        />
                        Custom savings estimate for your exact branch orders
                      </div>
                      <div className="flex items-center gap-2.5">
                        <CheckCircle2
                          className={`size-4 shrink-0 ${
                            tone.isDark ? "text-emerald-300" : "text-emerald-600"
                          }`}
                        />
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
                    className="text-xs font-bold tracking-wide"
                    style={{ color: tone.isDark ? "#c4b5fd" : accentHex }}
                  >
                    {section.badge}
                  </p>
                )}
                <h2
                  className={`mt-2 font-display text-2xl font-extrabold tracking-tight sm:text-4xl ${tone.heading}`}
                >
                  {renderHighlightedHeading(
                    section.heading,
                    section.highlight,
                    tone.isDark ? "#c4b5fd" : accentHex,
                  )}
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
              <div className="font-extrabold text-espresso">Quick Links</div>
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
              <div className="font-extrabold text-espresso">Direct Contact</div>
              {g.footerAddress && (
                <p className="flex items-start gap-2 pt-1">
                  <MapPin className="mt-0.5 size-3.5 shrink-0" style={{ color: accentHex }} />
                  <span>{g.footerAddress}</span>
                </p>
              )}
              {displayFooterPhone && (
                <p className="flex items-center gap-2">
                  <Phone className="size-3.5 shrink-0" style={{ color: accentHex }} />
                  <a
                    href={`tel:${displayFooterPhone.replace(/[^\d+]/g, "")}`}
                    className="font-semibold hover:text-primary"
                  >
                    {displayFooterPhone}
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

          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-espresso/10 pt-6 text-xs text-muted-foreground">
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
