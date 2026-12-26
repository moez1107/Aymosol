import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  FileCheck2,
  GitBranch,
  LayoutDashboard,
  ListChecks,
  Lock,
  MessageCircle,
  Printer,
  ReceiptText,
  RotateCcw,
  Send,
  ShieldCheck,
  X,
} from "lucide-react";
import { buildAbsoluteUrl } from "@/lib/seo-inventory";
import { JsonLd } from "@/components/seo/JsonLd";
import { buildBreadcrumbSchema, buildWebPageSchema } from "@/lib/schema-engine";
import {
  formatTrackMoney,
  PORTAL_DEMO_FIXTURES,
  type DemoInvoice,
  type DemoMessage,
  type DemoMilestone,
  type DemoTask,
  type MarketTrack,
} from "@/lib/batch1-data";

export const Route = createFileRoute("/portal-demo")({
  head: () => {
    const title = "Live Client Portal Demo — No Login Required | AYMO";
    const description =
      "Experience how AYMO Digital delivers projects in real time. Approve sprint tasks, sign off milestones, chat with engineering, and inspect receipts — no login required.";
    const canonical = buildAbsoluteUrl("/portal-demo");
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { property: "og:url", content: canonical },
      ],
      links: [{ rel: "canonical", href: canonical }],
    };
  },
  component: PortalDemoPage,
});

type DemoTab = "overview" | "tasks" | "milestones" | "chat" | "invoices";
type TaskFilter = "all" | "in_review" | "in_progress" | "done";

function cloneFixture(track: MarketTrack) {
  const f = PORTAL_DEMO_FIXTURES[track];
  return {
    tasks: f.tasks.map((t) => ({ ...t })),
    milestones: f.milestones.map((m) => ({ ...m, deliverables: [...m.deliverables] })),
    messages: f.messages.map((m) => ({ ...m })),
    invoices: f.invoices.map((i) => ({ ...i })),
    activities: f.activities.map((a) => ({ ...a })),
  };
}

function PortalDemoPage() {
  const [track, setTrack] = useState<MarketTrack>("pk");
  const [tab, setTab] = useState<DemoTab>("overview");
  const [taskFilter, setTaskFilter] = useState<TaskFilter>("all");
  const [chatDraft, setChatDraft] = useState("");
  const [replyPending, setReplyPending] = useState(false);
  const [receiptModal, setReceiptModal] = useState<DemoInvoice | null>(null);
  const replyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [state, setState] = useState(() => cloneFixture("pk"));

  const fixture = PORTAL_DEMO_FIXTURES[track];

  useEffect(() => {
    return () => {
      if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    };
  }, []);

  function switchTrack(next: MarketTrack) {
    if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    setReplyPending(false);
    setReceiptModal(null);
    setTaskFilter("all");
    setTrack(next);
    setState(cloneFixture(next));
  }

  function resetDemo() {
    if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    setReplyPending(false);
    setReceiptModal(null);
    setTaskFilter("all");
    setState(cloneFixture(track));
    toast.success("Sandbox reset to starting state.");
  }

  function prependActivity(text: string) {
    setState((prev) => ({
      ...prev,
      activities: [{ id: `act-${Date.now()}`, time: "Just now", text }, ...prev.activities].slice(
        0,
        8,
      ),
    }));
  }

  function handleApproveTask(taskId: string) {
    const target = state.tasks.find((t) => t.id === taskId);
    if (!target || target.status === "done") return;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId ? { ...t, status: "done" as const, dueLabel: "Approved" } : t,
      ),
    }));
    prependActivity(`You approved "${target.title}"`);
    toast.success("Task marked as approved — progress updated live.");
  }

  function handleApproveMilestone(milestoneId: string) {
    const idx = state.milestones.findIndex((m) => m.id === milestoneId);
    const target = state.milestones[idx];
    if (!target || target.status === "approved") return;

    setState((prev) => ({
      ...prev,
      milestones: prev.milestones.map((m, i) => {
        if (m.id === milestoneId) return { ...m, status: "approved" as const };
        if (i === idx + 1 && m.status === "upcoming") {
          return { ...m, status: "awaiting_approval" as const };
        }
        return m;
      }),
      invoices: prev.invoices.map((inv, i) => {
        if (i === idx && inv.status === "escrow_pending") {
          return {
            ...inv,
            status: "paid" as const,
            date: "Approved today",
            reference: track === "pk" ? "IBFT-DEMO-991" : "ch_demo_approved",
          };
        }
        if (i === idx + 1 && inv.status === "scheduled") {
          return { ...inv, status: "escrow_pending" as const, date: "Due upon sign-off" };
        }
        return inv;
      }),
    }));
    prependActivity(`Signed off ${target.phase}: ${target.title}`);
    toast.success(`${target.phase} approved — receipt generated in Invoices tab.`);
  }

  function handleSendMessage(e: React.FormEvent) {
    e.preventDefault();
    const clean = chatDraft.trim();
    if (!clean) return;
    const nowLabel = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const outgoing: DemoMessage = {
      id: `m-${Date.now()}`,
      sender: "client",
      author: fixture.clientName,
      role: "You (Demo)",
      time: nowLabel,
      text: clean,
    };
    setState((prev) => ({
      ...prev,
      messages: [...prev.messages, outgoing],
    }));
    setChatDraft("");
    prependActivity("Sent message inside Live Delivery Room");

    if (replyTimerRef.current) clearTimeout(replyTimerRef.current);
    setReplyPending(true);
    replyTimerRef.current = setTimeout(() => {
      const reply: DemoMessage = {
        id: `r-${Date.now()}`,
        sender: "team",
        author: fixture.leadName,
        role: "Delivery Lead",
        time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        text: `Got it — logged directly into your active sprint queue. In a live project, our engineers reply here within ${fixture.responseSlaLabel.toLowerCase()} with staging proof attached.`,
      };
      setState((prev) => ({
        ...prev,
        messages: [...prev.messages, reply],
      }));
      setReplyPending(false);
    }, 650);
  }

  const completedTasks = state.tasks.filter((t) => t.status === "done").length;
  const reviewTasks = state.tasks.filter((t) => t.status === "in_review").length;
  const progressPct = Math.round((completedTasks / Math.max(1, state.tasks.length)) * 100);
  const approvedMilestones = state.milestones.filter((m) => m.status === "approved").length;

  const visibleTasks = useMemo(() => {
    if (taskFilter === "all") return state.tasks;
    return state.tasks.filter((t) => t.status === taskFilter);
  }, [state.tasks, taskFilter]);

  const navItems: Array<{ id: DemoTab; label: string; icon: typeof LayoutDashboard; count?: number }> = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "tasks", label: "Sprint Tasks", icon: ListChecks, ...(reviewTasks > 0 ? { count: reviewTasks } : {}) },
    { id: "milestones", label: "Milestones", icon: FileCheck2 },
    { id: "chat", label: "Delivery Room", icon: MessageCircle },
    { id: "invoices", label: "Invoices & Receipts", icon: ReceiptText },
  ];

  const jsonLd = [
    buildWebPageSchema({
      path: "/portal-demo",
      title: "Live Client Portal Demo — No Login Required | AYMO",
      description:
        "Interactive client portal sandbox showing live sprint approvals, milestone sign-offs, delivery chat, and receipts.",
    }),
    buildBreadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Client Portal Demo", path: "/portal-demo" },
    ]),
  ];

  return (
    <div className="min-h-screen bg-[#FAFAF8] text-[#24262B]">
      <JsonLd data={jsonLd} />

      {/* Quiet Top Sandbox Bar */}
      <header className="sticky top-0 z-30 border-b border-[#ECEBE8] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1380px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-4">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#85858D] transition-colors hover:text-[#24262B]"
            >
              <ArrowLeft className="h-3.5 w-3.5 text-[#85BBD6]" />
              Back to site
            </Link>
            <span className="hidden h-4 w-px bg-[#ECEBE8] sm:block" />
            <div className="hidden items-center gap-2 sm:flex">
              <span className="inline-block h-2 w-2 rounded-full bg-[#638D79]" />
              <span className="text-xs font-semibold text-[#24262B]">
                Interactive Client Portal Demo
              </span>
              <span className="text-[11px] text-[#85858D]">— No login required</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Clean Market Track Switch (Zero Currency Mix) */}
            <div
              role="group"
              aria-label="Choose market preview"
              className="inline-flex rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] p-0.5"
            >
              {(
                [
                  { id: "pk", label: "Pakistan (PKR)" },
                  { id: "intl", label: "UK / US (GBP)" },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => switchTrack(item.id)}
                  className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-all ${
                    track === item.id
                      ? "bg-white text-[#24262B] shadow-2xs ring-1 ring-[#ECEBE8]"
                      : "text-[#85858D] hover:text-[#24262B]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={resetDemo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECEBE8] bg-white px-3 py-1.5 text-xs font-medium text-[#85858D] hover:border-[#85BBD6] hover:text-[#24262B]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Reset</span>
            </button>

            <Link
              to="/book"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#24262B] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#24262B]/90"
            >
              Book a Call
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Intro Strip */}
      <div className="mx-auto max-w-[1380px] px-4 pt-8 pb-4 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#85858D]">
              Inside AYMO Delivery · Live Interactive Sandbox
            </p>
            <h1 className="mt-1.5 font-heading text-2xl font-bold tracking-tight text-[#24262B] sm:text-3xl">
              Try the exact portal our clients use every week.
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-[#85858D]">
              Approve a task, sign off a milestone, send a message, or open a receipt. Everything
              below works live in this preview so you can inspect our transparency before booking a
              call.
            </p>
          </div>
          <Link
            to="/guarantee"
            className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#ECEBE8] bg-white px-4 py-2 text-xs font-semibold text-[#24262B] transition-colors hover:border-[#85BBD6]"
          >
            <ShieldCheck className="h-4 w-4 text-[#638D79]" />
            Read Day-1 Ownership &amp; Kill-Switch Terms
          </Link>
        </div>
      </div>

      {/* Interactive Workspace Container */}
      <div className="mx-auto flex max-w-[1380px] flex-col gap-6 px-4 pb-16 sm:px-6 lg:flex-row lg:px-8">
        {/* Sidebar */}
        <aside className="w-full shrink-0 rounded-2xl border border-[#ECEBE8] bg-white p-5 shadow-xs lg:sticky lg:top-20 lg:h-fit lg:w-64">
          <div className="mb-5 rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] p-3.5">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#E5F3FA] text-sm font-bold text-[#2D6E92]">
                {fixture.clientName.slice(0, 1)}
              </div>
              <div className="min-w-0">
                <p className="truncate font-heading text-sm font-bold text-[#24262B]">
                  {fixture.clientName}
                </p>
                <p className="truncate text-[11px] text-[#85858D]">{fixture.companyName}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between border-t border-[#ECEBE8] pt-2 text-[10px]">
              <span className="font-mono text-[#85858D]">{fixture.accountCode}</span>
              <span className="font-semibold text-[#638D79]">Sample Workspace</span>
            </div>
          </div>

          <nav className="grid grid-cols-2 gap-1 sm:grid-cols-3 lg:grid-cols-1">
            {navItems.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-left text-xs font-medium transition-all ${
                    active
                      ? "border border-[#85BBD6]/35 bg-[#E5F3FA] font-semibold text-[#24262B]"
                      : "text-[#85858D] hover:bg-[#FAFAF8] hover:text-[#24262B]"
                  }`}
                >
                  <item.icon
                    className={`h-4 w-4 shrink-0 ${active ? "text-[#2D6E92]" : "text-[#85858D]"}`}
                  />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.count ? (
                    <span className="rounded-full bg-[#24262B] px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {item.count}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </nav>

          <div className="mt-5 hidden space-y-2 border-t border-[#ECEBE8] pt-4 text-[11px] text-[#85858D] lg:block">
            <div className="flex items-center gap-2">
              <GitBranch className="h-3.5 w-3.5 text-[#85BBD6]" />
              <span className="truncate font-mono">{fixture.repoSlug}</span>
            </div>
            <div className="flex items-center gap-2">
              <Lock className="h-3.5 w-3.5 text-[#638D79]" />
              <span>100% client-owned repo</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-3.5 w-3.5 text-[#85BBD6]" />
              <span>SLA: {fixture.responseSlaLabel}</span>
            </div>
          </div>
        </aside>

        {/* Main Workspace Panel */}
        <main className="min-w-0 flex-1 space-y-5">
          {/* Active Project Context Strip */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#ECEBE8] bg-white px-6 py-4 shadow-xs">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-wide text-[#85858D]">
                {fixture.currencyLabel}
              </p>
              <h2 className="mt-0.5 font-heading text-base font-bold text-[#24262B] sm:text-lg">
                {fixture.projectTitle}
              </h2>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-[11px] text-[#85858D]">Operating Hours</p>
              <p className="text-xs font-medium text-[#24262B]">{fixture.officeHoursNote}</p>
            </div>
          </div>

          {/* TAB: OVERVIEW */}
          {tab === "overview" && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <KpiBox label="Sprint Progress" value={`${progressPct}%`} sub={`${completedTasks} of ${state.tasks.length} tasks done`} />
                <KpiBox label="Awaiting Your Review" value={String(reviewTasks)} sub={reviewTasks > 0 ? "Click Sprint Tasks to approve" : "All caught up"} />
                <KpiBox label="Milestones Signed" value={`${approvedMilestones} / ${state.milestones.length}`} sub="Staged billing protection" />
                <KpiBox label="Next Friday Report" value={fixture.fridayReportDate.split(",")[0] ?? "Friday"} sub={fixture.fridayReportDate.split(",")[1]?.trim() ?? ""} />
              </div>

              <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
                <div className="rounded-2xl border border-[#ECEBE8] bg-white p-6 shadow-xs xl:col-span-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading text-base font-bold text-[#24262B]">
                      Delivery Progress
                    </h3>
                    <span className="font-mono text-xs font-semibold text-[#2D6E92]">
                      {progressPct}% complete
                    </span>
                  </div>
                  <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-[#FAFAF8] ring-1 ring-[#ECEBE8]">
                    <div
                      className="h-full rounded-full bg-[#85BBD6] transition-all duration-500"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <p className="mt-4 text-xs text-[#85858D]">
                    Every deliverable goes through client review before a milestone invoice is
                    unlocked. Try approving one of the items below to see how the workspace reacts.
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTaskFilter("in_review");
                        setTab("tasks");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#24262B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#24262B]/90"
                    >
                      Review Pending Tasks ({reviewTasks})
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("milestones")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECEBE8] bg-white px-4 py-2 text-xs font-semibold text-[#24262B] hover:border-[#85BBD6]"
                    >
                      Inspect Milestones
                    </button>
                    <button
                      type="button"
                      onClick={() => setTab("chat")}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECEBE8] bg-white px-4 py-2 text-xs font-semibold text-[#24262B] hover:border-[#85BBD6]"
                    >
                      Message Delivery Lead
                    </button>
                  </div>
                </div>

                <div className="rounded-2xl border border-[#ECEBE8] bg-white p-6 shadow-xs">
                  <h3 className="font-heading text-base font-bold text-[#24262B]">
                    Recent Activity
                  </h3>
                  <ul className="mt-4 space-y-3">
                    {state.activities.slice(0, 5).map((act) => (
                      <li key={act.id} className="border-b border-[#ECEBE8] pb-3 last:border-0 last:pb-0">
                        <p className="text-xs font-medium text-[#24262B]">{act.text}</p>
                        <p className="mt-0.5 text-[11px] text-[#85858D]">{act.time}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* TAB: TASKS */}
          {tab === "tasks" && (
            <div className="rounded-2xl border border-[#ECEBE8] bg-white p-6 shadow-xs">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-heading text-base font-bold text-[#24262B]">
                    Active Sprint Tasks
                  </h3>
                  <p className="text-xs text-[#85858D]">
                    Click &ldquo;Approve&rdquo; on any item in review to update sprint progress.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "in_review", label: "In Review" },
                      { id: "in_progress", label: "In Progress" },
                      { id: "done", label: "Done" },
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setTaskFilter(f.id)}
                      className={`rounded-lg px-3 py-1.5 text-[11px] font-semibold transition-colors ${
                        taskFilter === f.id
                          ? "bg-[#E5F3FA] text-[#24262B] ring-1 ring-[#85BBD6]/40"
                          : "bg-[#FAFAF8] text-[#85858D] hover:text-[#24262B]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="divide-y divide-[#ECEBE8]">
                {visibleTasks.map((t: DemoTask) => (
                  <div
                    key={t.id}
                    className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] font-semibold text-[#85858D]">
                          {t.sprint}
                        </span>
                        <TaskStatusBadge status={t.status} />
                      </div>
                      <p className="text-sm font-semibold text-[#24262B]">{t.title}</p>
                      <p className="text-xs text-[#85858D]">
                        {t.owner} ({t.role}) — {t.note}
                      </p>
                    </div>
                    <div className="shrink-0">
                      {t.status === "in_review" ? (
                        <button
                          type="button"
                          onClick={() => handleApproveTask(t.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#24262B] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#24262B]/90"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve Task
                        </button>
                      ) : t.status === "done" ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#638D79]">
                          <CheckCircle2 className="h-4 w-4" /> Approved
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-[#85858D]">{t.dueLabel}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB: MILESTONES */}
          {tab === "milestones" && (
            <div className="space-y-4">
              {state.milestones.map((m: DemoMilestone) => (
                <div
                  key={m.id}
                  className="rounded-2xl border border-[#ECEBE8] bg-white p-6 shadow-xs"
                >
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11px] font-semibold uppercase text-[#85858D]">
                          {m.phase} · {m.targetDate}
                        </span>
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            m.status === "approved"
                              ? "bg-emerald-50 text-emerald-700"
                              : m.status === "awaiting_approval"
                                ? "bg-[#E5F3FA] text-[#2D6E92]"
                                : "bg-[#FAFAF8] text-[#85858D]"
                          }`}
                        >
                          {m.status === "approved"
                            ? "Signed & Approved"
                            : m.status === "awaiting_approval"
                              ? "Ready for Sign-Off"
                              : "Upcoming"}
                        </span>
                      </div>
                      <h3 className="font-heading text-lg font-bold text-[#24262B]">{m.title}</h3>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {m.deliverables.map((d) => (
                          <span
                            key={d}
                            className="rounded-lg border border-[#ECEBE8] bg-[#FAFAF8] px-2.5 py-1 text-[11px] font-medium text-[#24262B]"
                          >
                            {d}
                          </span>
                        ))}
                      </div>
                      <p className="flex items-center gap-1.5 pt-1 text-xs text-[#638D79]">
                        <Lock className="h-3.5 w-3.5" />
                        {m.ownershipNote}
                      </p>
                    </div>

                    <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                      <p className="font-heading text-xl font-bold text-[#24262B]">
                        {formatTrackMoney(m.amount, fixture.currency)}
                      </p>
                      {m.status === "awaiting_approval" && (
                        <button
                          type="button"
                          onClick={() => handleApproveMilestone(m.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#24262B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#24262B]/90"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Approve Milestone
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* TAB: CHAT */}
          {tab === "chat" && (
            <div className="flex h-[520px] flex-col rounded-2xl border border-[#ECEBE8] bg-white shadow-xs">
              <div className="flex items-center justify-between border-b border-[#ECEBE8] px-6 py-4">
                <div>
                  <h3 className="font-heading text-sm font-bold text-[#24262B]">
                    Live Delivery Room — {fixture.leadName}
                  </h3>
                  <p className="text-[11px] text-[#85858D]">
                    {fixture.leadRole} · Guaranteed reply: {fixture.responseSlaLabel}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#638D79]">
                  <span className="h-2 w-2 rounded-full bg-[#638D79]" /> Online Demo
                </span>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto bg-[#FAFAF8]/60 p-6">
                {state.messages.map((msg) => {
                  const mine = msg.sender === "client";
                  return (
                    <div
                      key={msg.id}
                      className={`flex ${mine ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-relaxed ${
                          mine
                            ? "bg-[#24262B] text-white"
                            : "border border-[#ECEBE8] bg-white text-[#24262B]"
                        }`}
                      >
                        <p className={`mb-1 text-[10px] font-semibold ${mine ? "text-white/70" : "text-[#85858D]"}`}>
                          {msg.author} · {msg.time}
                        </p>
                        <p>{msg.text}</p>
                      </div>
                    </div>
                  );
                })}
                {replyPending && (
                  <p className="text-[11px] italic text-[#85858D]">
                    {fixture.leadName} is typing…
                  </p>
                )}
              </div>

              <form
                onSubmit={handleSendMessage}
                className="flex items-center gap-2 border-t border-[#ECEBE8] p-4"
              >
                <input
                  value={chatDraft}
                  onChange={(e) => setChatDraft(e.target.value)}
                  placeholder="Try asking: When is the staging link ready?"
                  className="flex-1 rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] px-4 py-2.5 text-xs text-[#24262B] outline-none focus:border-[#85BBD6]"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#24262B] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#24262B]/90"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send
                </button>
              </form>
            </div>
          )}

          {/* TAB: INVOICES */}
          {tab === "invoices" && (
            <div className="rounded-2xl border border-[#ECEBE8] bg-white p-6 shadow-xs">
              <div className="mb-4">
                <h3 className="font-heading text-base font-bold text-[#24262B]">
                  Milestone Billing &amp; Verified Receipts ({fixture.currency})
                </h3>
                <p className="text-xs text-[#85858D]">
                  No lump-sum upfront lock-in. Each invoice unlocks only when you approve its
                  milestone.
                </p>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#ECEBE8] text-[11px] font-semibold uppercase tracking-wide text-[#85858D]">
                      <th className="py-3 pr-4">Invoice</th>
                      <th className="py-3 pr-4">Milestone</th>
                      <th className="py-3 pr-4">Amount</th>
                      <th className="py-3 pr-4">Method</th>
                      <th className="py-3 pr-4">Status</th>
                      <th className="py-3 text-right">Receipt</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#ECEBE8]">
                    {state.invoices.map((inv) => (
                      <tr key={inv.id}>
                        <td className="py-3.5 pr-4 font-mono font-semibold text-[#24262B]">
                          {inv.number}
                        </td>
                        <td className="py-3.5 pr-4 text-[#24262B]">{inv.title}</td>
                        <td className="py-3.5 pr-4 font-semibold text-[#24262B]">
                          {formatTrackMoney(inv.amount, fixture.currency)}
                        </td>
                        <td className="py-3.5 pr-4 text-[#85858D]">{inv.method}</td>
                        <td className="py-3.5 pr-4">
                          <span
                            className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              inv.status === "paid"
                                ? "bg-emerald-50 text-emerald-700"
                                : inv.status === "escrow_pending"
                                  ? "bg-[#E5F3FA] text-[#2D6E92]"
                                  : "bg-[#FAFAF8] text-[#85858D]"
                            }`}
                          >
                            {inv.status === "paid"
                              ? "Paid & Receipted"
                              : inv.status === "escrow_pending"
                                ? "Awaiting Sign-Off"
                                : "Scheduled"}
                          </span>
                        </td>
                        <td className="py-3.5 text-right">
                          {inv.status === "paid" ? (
                            <button
                              type="button"
                              onClick={() => setReceiptModal(inv)}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#ECEBE8] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#24262B] hover:border-[#85BBD6]"
                            >
                              <Printer className="h-3 w-3" />
                              View Receipt
                            </button>
                          ) : (
                            <span className="text-[11px] text-[#85858D]">{inv.date}</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Quiet Closing CTA */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#ECEBE8] bg-white px-6 py-5 shadow-xs">
            <div>
              <p className="font-heading text-sm font-bold text-[#24262B]">
                Want this level of clarity on your project?
              </p>
              <p className="text-xs text-[#85858D]">
                Every client receives a real private portal from Day 1 — backed by our Kill-Switch
                guarantee.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Link
                to="/guarantee"
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] px-4 py-2 text-xs font-semibold text-[#24262B] hover:border-[#85BBD6]"
              >
                Read Guarantee
              </Link>
              <Link
                to="/book"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#24262B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#24262B]/90"
              >
                <Calendar className="h-3.5 w-3.5" />
                Book 30-Min Call
              </Link>
            </div>
          </div>
        </main>
      </div>

      {/* Printable Sample Receipt Modal */}
      {receiptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#24262B]/35 p-4 backdrop-blur-xs">
          <div className="w-full max-w-md rounded-2xl border border-[#ECEBE8] bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between border-b border-[#ECEBE8] pb-4">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-widest text-[#638D79]">
                  Sample Paid Receipt
                </p>
                <h3 className="mt-1 font-heading text-lg font-bold text-[#24262B]">
                  {receiptModal.number}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="rounded-lg p-1.5 text-[#85858D] hover:bg-[#FAFAF8]"
                aria-label="Close receipt preview"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <dl className="mt-4 space-y-2.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#85858D]">Client</dt>
                <dd className="font-semibold text-[#24262B]">{fixture.companyName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#85858D]">Description</dt>
                <dd className="max-w-[220px] text-right font-medium text-[#24262B]">
                  {receiptModal.title}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#85858D]">Payment Method</dt>
                <dd className="font-medium text-[#24262B]">{receiptModal.method}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#85858D]">Reference</dt>
                <dd className="font-mono text-[#24262B]">{receiptModal.reference}</dd>
              </div>
              <div className="flex justify-between border-t border-[#ECEBE8] pt-3 text-sm">
                <dt className="font-semibold text-[#24262B]">Total Paid</dt>
                <dd className="font-heading font-bold text-[#24262B]">
                  {formatTrackMoney(receiptModal.amount, fixture.currency)}
                </dd>
              </div>
            </dl>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="rounded-xl border border-[#ECEBE8] px-4 py-2 text-xs font-semibold text-[#24262B] hover:bg-[#FAFAF8]"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#24262B] px-4 py-2 text-xs font-semibold text-white hover:bg-[#24262B]/90"
              >
                <Printer className="h-3.5 w-3.5" />
                Print PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function KpiBox({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl border border-[#ECEBE8] bg-white p-5 shadow-xs">
      <p className="text-xs font-medium text-[#85858D]">{label}</p>
      <p className="mt-2 font-heading text-2xl font-bold text-[#24262B]">{value}</p>
      <p className="mt-1 text-[11px] text-[#85858D]">{sub}</p>
    </div>
  );
}

function TaskStatusBadge({ status }: { status: DemoTask["status"] }) {
  const styles =
    status === "done"
      ? "bg-emerald-50 text-emerald-700"
      : status === "in_review"
        ? "bg-[#E5F3FA] text-[#2D6E92]"
        : status === "in_progress"
          ? "bg-amber-50 text-amber-700"
          : "bg-[#FAFAF8] text-[#85858D]";
  const label =
    status === "done"
      ? "Approved"
      : status === "in_review"
        ? "In Review"
        : status === "in_progress"
          ? "In Progress"
          : "Queued";
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${styles}`}>
      {label}
    </span>
  );
}
