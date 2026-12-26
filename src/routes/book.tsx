import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Loader2,
  MessageCircle,
  Phone,
  Video,
} from "lucide-react";
import { toast } from "sonner";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import { getStoredAttribution, getStoredReferralCode } from "@/lib/attribution";

export const Route = createFileRoute("/book")({
  head: () => ({
    meta: [
      { title: "Book a Free Strategy Call — Real-Time Calendar | AYMO" },
      {
        name: "description",
        content:
          "Pick a live available 30-minute slot with Aymo Digital. Receive an instant HD video meeting link and calendar invite automatically.",
      },
    ],
    links: [{ rel: "canonical", href: buildAbsoluteUrl("/book") }],
  }),
  component: BookCallPage,
});

interface SlotItem {
  time: string;
  label: string;
  available: boolean;
}

interface ConfirmedBooking {
  id: string;
  date: string;
  time: string;
  timeLabel: string;
  timezone: string;
  meetingType: string;
  meetingUrl: string | null;
  icsContent: string;
}

function formatDayPill(dateStr: string) {
  const d = new Date(`${dateStr}T12:00:00Z`);
  return {
    dayName: d.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
    dayNum: d.toLocaleDateString("en-US", { day: "numeric", timeZone: "UTC" }),
    month: d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }),
  };
}

function BookCallPage() {
  const [dates, setDates] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState("");
  const [slots, setSlots] = useState<SlotItem[]>([]);
  const [selectedTime, setSelectedTime] = useState("");
  const [loadingSlots, setLoadingSlots] = useState(true);
  const [timezone, setTimezone] = useState("PKT (UTC+5)");

  const [meetingType, setMeetingType] = useState<"video" | "whatsapp" | "phone">("video");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [service, setService] = useState("Web Platform / SaaS");
  const [budget, setBudget] = useState("$2,000 – $5,000");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<ConfirmedBooking | null>(null);

  const loadSlots = useCallback(async (date?: string) => {
    setLoadingSlots(true);
    try {
      const q = date ? `?date=${encodeURIComponent(date)}` : "";
      const resp = await fetch(`/api/bookings/schedule${q}`);
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        dates?: string[];
        selectedDate?: string;
        slots?: SlotItem[];
        timezone?: string;
      };
      if (!resp.ok || !data.ok) {
        toast.error("Could not load available slots.");
        return;
      }
      if (data.dates) setDates(data.dates);
      if (data.selectedDate) setSelectedDate(data.selectedDate);
      if (data.slots) {
        setSlots(data.slots);
        const firstOpen = data.slots.find((s) => s.available);
        setSelectedTime(firstOpen ? firstOpen.time : "");
      }
      if (data.timezone) setTimezone(data.timezone);
    } finally {
      setLoadingSlots(false);
    }
  }, []);

  useEffect(() => {
    void loadSlots();
  }, [loadSlots]);

  async function submitBooking(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedDate || !selectedTime) {
      toast.error("Please select an available date and time slot.");
      return;
    }
    setSubmitting(true);
    try {
      const attribution = getStoredAttribution() ?? undefined;
      const refCode = getStoredReferralCode() ?? undefined;
      const resp = await fetch("/api/bookings/schedule", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          date: selectedDate,
          time: selectedTime,
          meetingType,
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          company: company.trim(),
          service,
          budget,
          notes: notes.trim(),
          ...(attribution ? { attribution } : {}),
          ...(refCode ? { refCode } : {}),
        }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        booking?: ConfirmedBooking;
        error?: string;
      };
      if (!resp.ok || !data.ok || !data.booking) {
        toast.error(data.error || "Could not confirm booking.");
        if (resp.status === 409) void loadSlots(selectedDate);
        return;
      }
      setConfirmed(data.booking);
      toast.success("Discovery call confirmed! Meeting link generated.");
    } finally {
      setSubmitting(false);
    }
  }

  function downloadIcs() {
    if (!confirmed) return;
    const blob = new Blob([confirmed.icsContent], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `aymo-call-${confirmed.date}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-[#faf8f5] pb-20 text-espresso">
      <JsonLd
        data={buildWebPageSchema({
          path: "/book",
          title: "Book a Free Strategy Call — Real-Time Calendar | AYMO",
          description:
            "Pick an open 30-minute discovery slot and receive an instant HD video meeting link.",
        })}
      />
      <JsonLd
        data={buildBreadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Book a Call", path: "/book" },
        ])}
      />

      <div className="mx-auto max-w-5xl px-5 pt-14 sm:pt-20">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-espresso/15 bg-white px-3.5 py-1 text-xs font-semibold text-cocoa">
            <Calendar className="h-3.5 w-3.5" /> Live Availability · {timezone}
          </span>
          <h1 className="mt-4 font-display text-4xl font-bold tracking-tight sm:text-5xl">
            Book a Free 30-Min Growth Call
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-espresso/70 sm:text-base">
            Real available slots synced directly to our booking calendar. Confirm once to get an instant HD video meeting link and calendar invite.
          </p>
        </div>

        {confirmed ? (
          <div className="mx-auto mt-10 max-w-xl rounded-3xl border border-emerald-200 bg-white p-8 text-center shadow-lg">
            <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
            <h2 className="mt-4 font-display text-2xl font-bold text-espresso">
              Your Call Is Confirmed!
            </h2>
            <p className="mt-2 text-sm text-espresso/70">
              {confirmed.date} at <strong>{confirmed.timeLabel}</strong> ({confirmed.timezone})
            </p>

            {confirmed.meetingUrl && (
              <div className="mt-5 rounded-2xl border border-espresso/10 bg-[#faf8f5] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-espresso/55">
                  Instant HD Video Room
                </p>
                <a
                  href={confirmed.meetingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 inline-flex items-center gap-2 rounded-xl bg-espresso px-5 py-2.5 text-sm font-semibold text-white hover:bg-cocoa"
                >
                  <Video className="h-4 w-4" /> Open Meeting Link
                </a>
                <p className="mt-2 break-all font-mono text-[11px] text-espresso/60">
                  {confirmed.meetingUrl}
                </p>
              </div>
            )}

            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={downloadIcs}
                className="inline-flex items-center gap-1.5 rounded-xl border border-espresso/15 bg-white px-4 py-2 text-xs font-semibold text-espresso hover:bg-cream"
              >
                <Download className="h-3.5 w-3.5" /> Add to Calendar (.ics)
              </button>
              <Link
                to="/free-audit"
                className="inline-flex items-center gap-1.5 rounded-xl border border-espresso/15 bg-white px-4 py-2 text-xs font-semibold text-espresso hover:bg-cream"
              >
                Run Free SEO Audit
              </Link>
            </div>
            <p className="mt-4 text-xs text-espresso/55">
              A confirmation email with your meeting link has also been sent to {email}.
            </p>
          </div>
        ) : (
          <form
            onSubmit={submitBooking}
            className="mt-10 grid gap-6 rounded-3xl border border-espresso/12 bg-white p-6 shadow-sm lg:grid-cols-5"
          >
            {/* Left: Real Date & Slot Picker */}
            <div className="space-y-5 lg:col-span-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-espresso/55">
                  1. Pick a Date
                </p>
                <div className="mt-2.5 grid grid-cols-4 gap-2 sm:grid-cols-7">
                  {dates.map((d) => {
                    const p = formatDayPill(d);
                    const active = d === selectedDate;
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() => void loadSlots(d)}
                        className={`rounded-xl border px-2 py-2.5 text-center transition-all ${
                          active
                            ? "border-espresso bg-espresso text-white shadow-sm"
                            : "border-espresso/12 bg-[#faf8f5] text-espresso hover:border-espresso/40"
                        }`}
                      >
                        <div className="text-[10px] font-semibold uppercase opacity-75">
                          {p.dayName}
                        </div>
                        <div className="text-base font-bold leading-tight">{p.dayNum}</div>
                        <div className="text-[10px] opacity-70">{p.month}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold uppercase tracking-wider text-espresso/55">
                    2. Pick an Available Slot ({timezone})
                  </p>
                  {loadingSlots && <Loader2 className="h-3.5 w-3.5 animate-spin text-cocoa" />}
                </div>
                <div className="mt-2.5 grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {slots.map((slot) => {
                    const active = slot.time === selectedTime;
                    return (
                      <button
                        key={slot.time}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => setSelectedTime(slot.time)}
                        className={`rounded-xl border px-2 py-2 text-xs font-semibold transition-all ${
                          !slot.available
                            ? "cursor-not-allowed border-espresso/8 bg-neutral-100 text-neutral-400 line-through"
                            : active
                              ? "border-espresso bg-espresso text-white"
                              : "border-espresso/15 bg-white text-espresso hover:border-espresso/45"
                        }`}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-espresso/55">
                  3. Meeting Format
                </p>
                <div className="mt-2.5 grid grid-cols-3 gap-2">
                  {[
                    { id: "video" as const, label: "HD Video Link", icon: Video },
                    { id: "whatsapp" as const, label: "WhatsApp Call", icon: MessageCircle },
                    { id: "phone" as const, label: "Phone Call", icon: Phone },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setMeetingType(opt.id)}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                        meetingType === opt.id
                          ? "border-espresso bg-espresso text-white"
                          : "border-espresso/15 bg-[#faf8f5] text-espresso"
                      }`}
                    >
                      <opt.icon className="h-3.5 w-3.5" />
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Contact & Qualification Details */}
            <div className="space-y-3 rounded-2xl border border-espresso/10 bg-[#faf8f5] p-5 lg:col-span-2">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-espresso/60">
                <Clock className="h-3.5 w-3.5" /> Your Details
              </p>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Full name *"
                className="w-full rounded-xl border border-espresso/15 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-espresso"
              />
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address *"
                className="w-full rounded-xl border border-espresso/15 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-espresso"
              />
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone / WhatsApp"
                className="w-full rounded-xl border border-espresso/15 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-espresso"
              />
              <input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder="Company / Brand"
                className="w-full rounded-xl border border-espresso/15 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-espresso"
              />
              <select
                value={service}
                onChange={(e) => setService(e.target.value)}
                className="w-full rounded-xl border border-espresso/15 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-espresso"
              >
                <option>Web Platform / SaaS</option>
                <option>E-Commerce / Shopify</option>
                <option>SEO &amp; Organic Growth</option>
                <option>Meta / Google Paid Ads</option>
                <option>Mobile App Development</option>
                <option>CRM / AI Automation</option>
              </select>
              <select
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full rounded-xl border border-espresso/15 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-espresso"
              >
                <option>Under $800</option>
                <option>$800 – $2,000</option>
                <option>$2,000 – $5,000</option>
                <option>$5,000 – $15,000</option>
                <option>$15,000+</option>
              </select>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Briefly share your goal or website URL…"
                className="w-full resize-none rounded-xl border border-espresso/15 bg-white px-3.5 py-2.5 text-xs outline-none focus:border-espresso"
              />
              <button
                type="submit"
                disabled={submitting || !selectedTime}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-espresso px-4 py-3 text-sm font-semibold text-white hover:bg-cocoa disabled:opacity-50"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Confirm Discovery Call
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
