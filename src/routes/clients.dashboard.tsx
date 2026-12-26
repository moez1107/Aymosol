import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Copy,
  Eye,
  FileSignature,
  FolderKanban,
  Loader2,
  MessageSquare,
  Plus,
  ReceiptText,
} from "lucide-react";
import { toast } from "sonner";
import { PortalShell } from "@/components/portal/PortalShell";
import { usePortalRows } from "@/lib/use-portal";
import { supabase } from "@/integrations/supabase/legacy-client";
import { InvoiceModal } from "@/components/portal/InvoiceModal";
import { type InvoiceData, type InvoiceItem } from "@/components/portal/InvoiceDocument";
import { ProjectRequestModal } from "@/components/portal/ProjectRequestModal";
import { downloadIcsFile } from "@/lib/calendar";
import {
  buildClientDashboardMetrics,
  formatMoneySymbol,
} from "@/lib/proposal-helpers";

export const Route = createFileRoute("/clients/dashboard")({
  head: () => ({
    meta: [
      { title: "Client Command Center — AYMO DIGITAL Executive Suite" },
      {
        name: "description",
        content:
          "Live workspace for project progress, tasks, proposals & E-signatures, milestones, invoices, and team messages.",
      },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: () => (
    <PortalShell>{(client) => <Dashboard client={client} />}</PortalShell>
  ),
});

interface StaffMember {
  id: string;
  name: string;
  job_title: string | null;
  department: string | null;
  avatar_url: string | null;
}

interface ProposalRow {
  id: string;
  title: string;
  currency: string;
  total: number;
  status: string;
  valid_until: string | null;
  share_token: string;
  created_at: string;
}

interface ClientMessageRow {
  id: string;
  subject: string;
  body: string;
  sender: string;
  is_read: boolean;
  created_at: string;
}

function ConcentricRings({
  donePct,
  inProgressPct,
  backlogPct,
}: {
  donePct: number;
  inProgressPct: number;
  backlogPct: number;
}) {
  const size = 180;
  const center = size / 2;
  const strokeWidth = 9;

  const r1 = 68;
  const circ1 = 2 * Math.PI * r1;
  const dash1 = (circ1 * Math.min(100, Math.max(0, donePct))) / 100;

  const r2 = 52;
  const circ2 = 2 * Math.PI * r2;
  const dash2 = (circ2 * Math.min(100, Math.max(0, inProgressPct))) / 100;

  const r3 = 36;
  const circ3 = 2 * Math.PI * r3;
  const dash3 = (circ3 * Math.min(100, Math.max(0, backlogPct))) / 100;

  return (
    <div className="relative flex items-center justify-center shrink-0">
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle cx={center} cy={center} r={r1} stroke="#E5F3FA" strokeWidth={strokeWidth} fill="none" />
        <circle
          cx={center}
          cy={center}
          r={r1}
          stroke="#85BBD6"
          strokeWidth={strokeWidth}
          strokeDasharray={`${dash1} ${circ1}`}
          strokeLinecap="round"
          fill="none"
          className="transition-all duration-700 ease-out"
        />
        <circle cx={center} cy={center} r={r2} stroke="#F8E8EF" strokeWidth={strokeWidth} fill="none" />
        <circle
          cx={center}
          cy={center}
          r={r2}
          stroke="#D9A7BC"
          strokeWidth={strokeWidth}
          strokeDasharray={`${dash2} ${circ2}`}
          strokeLinecap="round"
          fill="none"
          className="transition-all duration-700 ease-out"
        />
        <circle cx={center} cy={center} r={r3} stroke="#ECEBE8" strokeWidth={strokeWidth} fill="none" />
        <circle
          cx={center}
          cy={center}
          r={r3}
          stroke="#A0CAD9"
          strokeWidth={strokeWidth}
          strokeDasharray={`${dash3} ${circ3}`}
          strokeLinecap="round"
          fill="none"
          className="transition-all duration-700 ease-out"
        />
      </svg>
    </div>
  );
}

function Dashboard({
  client,
}: {
  client: {
    id: string;
    name: string;
    email: string;
    company: string | null;
    avatar_url?: string | null;
    am_id?: string | null;
    phone?: string | null;
  };
}) {
  const { rows: projects, reload: reloadProjects } = usePortalRows<{
    id: string;
    title: string;
    service: string | null;
    status: string;
    progress: number;
    start_date: string | null;
    due_date: string | null;
    summary: string | null;
  }>("projects", client.id, { orderBy: "created_at" });

  const { rows: tasks } = usePortalRows<{
    id: string;
    title: string;
    status: string;
    priority: string;
    progress: number;
    assignee: string | null;
    due_date: string | null;
    created_at: string;
    updated_at?: string | null;
  }>("client_tasks", client.id, { orderBy: "created_at" });

  const { rows: invoices } = usePortalRows<{
    id: string;
    number: string;
    total: number;
    subtotal?: number;
    tax?: number;
    amount_paid: number;
    currency: string;
    status: string;
    due_date: string | null;
    created_at: string;
    notes: string | null;
    items?: InvoiceItem[] | null;
  }>("invoices", client.id, { orderBy: "created_at" });

  const { rows: activities, reload: reloadActivities } = usePortalRows<{
    id: string;
    action: string;
    description: string | null;
    created_at: string;
  }>("client_activities", client.id, { orderBy: "created_at" });

  const { rows: proposals } = usePortalRows<ProposalRow>("proposals", client.id, {
    orderBy: "created_at",
    select: "id, title, currency, total, status, valid_until, share_token, created_at",
  });

  const { rows: messages } = usePortalRows<ClientMessageRow>("client_messages", client.id, {
    orderBy: "created_at",
    select: "id, subject, body, sender, is_read, created_at",
  });

  const [milestones, setMilestones] = useState<
    Array<{
      id: string;
      project_id: string;
      title: string;
      description: string | null;
      status: string;
      due_date: string | null;
      created_at?: string | null;
    }>
  >([]);
  const [staffList, setStaffList] = useState<StaffMember[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceData | null>(null);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const [approvingMilestoneId, setApprovingMilestoneId] = useState<string | null>(null);

  useEffect(() => {
    if (projects.length === 0) {
      setMilestones([]);
      return;
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase.from as any)("project_milestones")
      .select("id, project_id, title, description, status, due_date, created_at")
      .in("project_id", projects.map((p) => p.id))
      .order("sort_order", { ascending: true })
      .then(({ data }: { data: typeof milestones | null }) => setMilestones(data ?? []));
  }, [projects]);

  useEffect(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    (supabase.from as any)("staff_members")
      .select("id, name, job_title, department, avatar_url")
      .limit(8)
      .then(({ data, error }: { data: StaffMember[] | null; error: unknown }) => {
        if (!error && Array.isArray(data)) {
          setStaffList(data);
        } else {
          setStaffList([]);
        }
      });
  }, []);

  const metrics = useMemo(
    () =>
      buildClientDashboardMetrics({
        projects,
        tasks,
        milestones,
        invoices,
        activities,
      }),
    [projects, tasks, milestones, invoices, activities],
  );

  const clientIdDisplay = client.am_id?.trim() || client.id.slice(0, 8).toUpperCase();

  function copyClientId() {
    navigator.clipboard.writeText(clientIdDisplay).catch(() => {});
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2000);
  }

  async function handleApproveMilestone(milestoneId: string, title: string) {
    setApprovingMilestoneId(milestoneId);
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const { error } = await (supabase.from as any)("project_milestones")
        .update({ status: "done" })
        .eq("id", milestoneId);
      if (error) {
        toast.error(error.message || "Could not approve milestone.");
        return;
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      await (supabase.from as any)("client_activities").insert({
        client_id: client.id,
        action: "milestone_approved",
        description: `Approved milestone "${title}".`,
      });
      setMilestones((prev) => prev.map((m) => (m.id === milestoneId ? { ...m, status: "done" } : m)));
      toast.success("Milestone signed off & approved!");
      reloadProjects();
      reloadActivities();
    } finally {
      setApprovingMilestoneId(null);
    }
  }

  const topTasks = tasks.slice(0, 3);
  const pendingMilestones = milestones.filter((m) => {
    const s = (m.status || "").toLowerCase();
    return s !== "done" && s !== "completed" && s !== "approved";
  });
  const latestMessages = messages.slice(0, 2);
  const unreadCount = messages.filter((m) => !m.is_read).length;

  return (
    <div className="space-y-6">
      {/* ── TOP HEADER BAR ── */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-5 border border-[#ECEBE8] shadow-xs">
        <div>
          <h1 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-[#24262B]">
            AYMO DIGITAL &times; {client.company || client.name}
          </h1>
          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#85858D]">
            <span>{client.company ? `${client.company} Client Workspace` : "Live Project & Billing Workspace"}</span>
            <span>|</span>
            <span className="font-mono">ID: {clientIdDisplay}</span>
            <button
              type="button"
              onClick={copyClientId}
              className="p-1 hover:text-[#24262B] transition-colors"
              aria-label="Copy Client ID"
              title="Copy Client ID"
            >
              {copiedId ? <Check className="h-3.5 w-3.5 text-[#638D79]" /> : <Copy className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {staffList.length > 0 && (
            <div className="flex items-center -space-x-2">
              {staffList.slice(0, 3).map((st) => (
                <div
                  key={st.id}
                  className="grid h-8 w-8 place-items-center rounded-full border-2 border-white bg-[#E5F3FA] text-[10px] font-bold text-[#24262B] overflow-hidden shadow-xs"
                  title={`${st.name}${st.job_title ? ` (${st.job_title})` : ""}`}
                >
                  {st.avatar_url ? (
                    <img src={st.avatar_url} alt={st.name} width={32} height={32} decoding="async" className="h-full w-full object-cover" />
                  ) : (
                    st.name.slice(0, 1).toUpperCase()
                  )}
                </div>
              ))}
              {staffList.length > 3 && (
                <div className="grid h-8 w-8 place-items-center rounded-full border-2 border-white bg-[#24262B] text-[10px] font-bold text-white shadow-xs">
                  +{staffList.length - 3}
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => setShowProjectModal(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#F8E8EF] hover:bg-[#F3D5E2] border border-[#D9A7BC]/40 px-4 py-2 text-xs font-semibold text-[#24262B] transition-colors shadow-2xs"
          >
            <Plus className="h-3.5 w-3.5 text-[#24262B]" />
            <span>New Project</span>
          </button>
        </div>
      </div>

      {/* ── LIVE SUMMARY KPI STRIP ── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#ECEBE8] bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold text-[#85858D]">Active &amp; Total Projects</p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#24262B]">{metrics.totalProjects}</p>
          <p className="mt-0.5 text-[11px] text-[#638D79]">{metrics.doneProjects} completed · {metrics.avgProgressPct}% avg</p>
        </div>
        <div className="rounded-2xl border border-[#ECEBE8] bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold text-[#85858D]">Tasks Completed</p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#24262B]">
            {metrics.completedTasks}/{metrics.totalTasks}
          </p>
          <p className="mt-0.5 text-[11px] text-[#85858D]">{metrics.openMilestones} milestones pending</p>
        </div>
        <div className="rounded-2xl border border-[#ECEBE8] bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold text-[#85858D]">Proposals</p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#24262B]">{proposals.length}</p>
          <p className="mt-0.5 text-[11px] text-[#85858D]">
            {proposals.filter((p) => p.status === "accepted").length} signed ·{" "}
            {proposals.filter((p) => p.status === "sent" || p.status === "viewed").length} awaiting review
          </p>
        </div>
        <div className="rounded-2xl border border-[#ECEBE8] bg-white p-4 shadow-xs">
          <p className="text-[11px] font-semibold text-[#85858D]">Balance Due ({metrics.primaryCurrency})</p>
          <p className="mt-1 font-heading text-2xl font-bold text-[#24262B]">
            {formatMoneySymbol(metrics.primaryCurrency, metrics.primaryDue)}
          </p>
          <p className="mt-0.5 text-[11px] text-[#85858D]">
            {formatMoneySymbol(metrics.primaryCurrency, metrics.primaryPaid)} paid of{" "}
            {formatMoneySymbol(metrics.primaryCurrency, metrics.primaryTotal)}
          </p>
        </div>
      </div>

      {/* ── MIDDLE ROW: ACTIVE TASKS + PROJECT COMPLETION RINGS ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-2xl bg-white p-6 border border-[#ECEBE8] shadow-xs">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-[#24262B]">Current Tasks</h2>
            <Link
              to="/clients/tasks"
              className="rounded-full bg-[#E5F3FA] hover:bg-[#D4EAF5] px-3.5 py-1 text-xs font-semibold text-[#24262B] transition-colors"
            >
              See All ({tasks.length})
            </Link>
          </div>

          {topTasks.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#ECEBE8] bg-[#FAFAF8] p-10 text-center">
              <p className="text-sm font-semibold text-[#24262B]">No tasks assigned yet</p>
              <p className="mt-1 text-xs text-[#85858D]">
                Once your delivery sprint starts, live task cards and progress bars appear here automatically.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {topTasks.map((t, idx) => {
                const isIceBlue = idx % 2 === 0;
                const cardBg = isIceBlue
                  ? "bg-[#E5F3FA] border-[#85BBD6]/30"
                  : "bg-[#F8E8EF] border-[#D9A7BC]/30";
                const barFill = isIceBlue ? "bg-[#85BBD6]" : "bg-[#D9A7BC]";
                const pct = Math.min(100, Math.max(0, Number(t.progress || 0)));

                return (
                  <Link
                    key={t.id}
                    to="/clients/tasks"
                    className={`flex flex-col justify-between rounded-2xl p-5 border ${cardBg} transition-transform hover:-translate-y-0.5 duration-200 min-h-[190px]`}
                  >
                    <div className="space-y-3">
                      <span className="inline-block rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-semibold capitalize text-[#24262B]">
                        {t.priority || "normal"} priority
                      </span>
                      <h3 className="font-heading text-base font-bold leading-snug text-[#24262B]">
                        {t.title}
                      </h3>
                    </div>

                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-[11px] text-[#5c4d44]">
                        <span className="truncate">{t.assignee || t.status.replace("_", " ")}</span>
                        {t.due_date && (
                          <span className="shrink-0">{new Date(t.due_date).toLocaleDateString()}</span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-black/5">
                          <div className={`h-full rounded-full ${barFill}`} style={{ width: `${pct}%` }} />
                        </div>
                        <span className="shrink-0 text-xs font-semibold text-[#24262B]">{pct}%</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 rounded-2xl bg-white p-6 border border-[#ECEBE8] shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-[#24262B]">Project Status</h2>
            <span className="text-xs font-medium text-[#85858D]">
              Total: {metrics.totalProjects}
            </span>
          </div>

          <div className="my-auto flex flex-col sm:flex-row lg:flex-row items-center justify-between gap-4 py-4">
            <div className="space-y-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#85BBD6]" />
                  <span className="text-xs text-[#85858D]">Completed ({metrics.doneProjects})</span>
                </div>
                <p className="font-heading text-2xl font-bold text-[#24262B] mt-0.5">{metrics.donePct}%</p>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#D9A7BC]" />
                  <span className="text-xs text-[#85858D]">In Progress ({metrics.inProgressProjects})</span>
                </div>
                <p className="font-heading text-2xl font-bold text-[#24262B] mt-0.5">{metrics.inProgressPct}%</p>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#A0CAD9]" />
                  <span className="text-xs text-[#85858D]">Queued ({metrics.backlogProjects})</span>
                </div>
                <p className="font-heading text-2xl font-bold text-[#24262B] mt-0.5">{metrics.backlogPct}%</p>
              </div>
            </div>

            <ConcentricRings
              donePct={metrics.donePct}
              inProgressPct={metrics.inProgressPct}
              backlogPct={metrics.backlogPct}
            />
          </div>
        </div>
      </div>

      {/* ── BOTTOM ROW: PROPOSALS & E-SIGN + REAL 6-DAY ACTIVITY TRACKER + REAL MESSAGES ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* 1. Real Proposals & E-Signatures */}
        <div className="rounded-2xl bg-white p-6 border border-[#ECEBE8] shadow-xs flex flex-col justify-between">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-[#24262B]">Proposals &amp; Approvals</h2>
              <span className="rounded-full bg-[#E5F3FA] px-2.5 py-0.5 text-[11px] font-semibold text-[#24262B]">
                {proposals.length}
              </span>
            </div>

            {proposals.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#ECEBE8] bg-[#FAFAF8] p-6 text-center text-xs text-[#85858D]">
                <FileSignature className="mx-auto mb-2 h-6 w-6 text-[#85BBD6]" />
                No proposals sent to your account yet.
              </div>
            ) : (
              <div className="space-y-3">
                {proposals.slice(0, 3).map((prop) => {
                  const accepted = prop.status === "accepted";
                  return (
                    <a
                      key={prop.id}
                      href={`/proposal/${encodeURIComponent(prop.share_token)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between gap-3 rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] p-3 hover:border-[#85BBD6] hover:bg-[#E5F3FA]/40 transition-colors"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-bold text-[#24262B]">{prop.title}</p>
                        <p className="mt-0.5 text-[11px] text-[#85858D]">
                          {formatMoneySymbol(prop.currency, prop.total)} ·{" "}
                          <span className={accepted ? "text-emerald-700 font-semibold" : "text-indigo-700 font-semibold"}>
                            {accepted ? "Signed" : prop.status}
                          </span>
                        </p>
                      </div>
                      <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[10px] font-bold text-[#24262B] border border-[#ECEBE8]">
                        {accepted ? "View PDF" : "Review & Sign"}
                      </span>
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {staffList.length > 0 && (
            <div className="mt-5 border-t border-[#ECEBE8] pt-4">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#85858D]">
                Delivery Team
              </p>
              <div className="flex flex-wrap gap-2">
                {staffList.slice(0, 3).map((st) => (
                  <span
                    key={st.id}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#ECEBE8] bg-[#FAFAF8] px-2.5 py-1 text-[11px] font-medium text-[#24262B]"
                  >
                    <span className="h-4 w-4 rounded-full bg-[#E5F3FA] grid place-items-center text-[9px] font-bold">
                      {st.name.slice(0, 1).toUpperCase()}
                    </span>
                    {st.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* 2. Real 6-Day Activity & Delivery Tracker */}
        <div className="rounded-2xl bg-white p-6 border border-[#ECEBE8] shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-[#24262B]">6-Day Activity Tracker</h2>
              <Link
                to="/clients/tasks"
                className="rounded-full bg-[#E5F3FA] hover:bg-[#D4EAF5] px-3 py-1 text-xs font-semibold text-[#24262B] transition-colors"
              >
                See All
              </Link>
            </div>
            <div className="mt-2 flex items-center justify-end gap-3 text-[11px] text-[#85858D]">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-[#D9A7BC]" /> Tasks
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-xs bg-[#85BBD6]" /> Updates
              </span>
            </div>
          </div>

          <div className="pt-6 pb-2 flex items-end justify-between gap-2 px-1">
            {metrics.trackerDays.map((day) => {
              const barColor =
                day.taskCount >= day.activityCount && day.taskCount > 0
                  ? "bg-[#D9A7BC]"
                  : "bg-[#85BBD6]";
              return (
                <div
                  key={day.dateKey}
                  className="flex flex-col items-center gap-1.5 flex-1"
                  title={`${day.dateKey}: ${day.taskCount} tasks, ${day.activityCount} updates`}
                >
                  <span className="text-[10px] font-semibold text-[#85858D]">{day.totalCount}</span>
                  <div className="w-7 h-24 rounded-full bg-[#F5F8FA] border border-[#ECEBE8] flex flex-col justify-end p-0.5 overflow-hidden">
                    {day.heightPct > 0 && (
                      <div
                        className={`w-full rounded-full ${barColor} transition-all duration-500`}
                        style={{ height: `${day.heightPct}%` }}
                      />
                    )}
                  </div>
                  <span className="text-[10px] font-medium text-[#85858D]">{day.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. Real Recent Messages Preview */}
        <div className="rounded-2xl bg-white p-6 border border-[#ECEBE8] shadow-xs flex flex-col justify-between">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="font-heading text-base font-bold text-[#24262B]">Messages</h2>
                {unreadCount > 0 && (
                  <span className="rounded-full bg-[#D9A7BC] px-2 py-0.5 text-[10px] font-bold text-white">
                    {unreadCount} new
                  </span>
                )}
              </div>
              <Link
                to="/clients/chat"
                className="rounded-full bg-[#E5F3FA] hover:bg-[#D4EAF5] px-3 py-1 text-xs font-semibold text-[#24262B] transition-colors"
              >
                See All
              </Link>
            </div>

            {latestMessages.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#ECEBE8] bg-[#FAFAF8] p-6 text-center text-xs text-[#85858D]">
                <MessageSquare className="mx-auto mb-2 h-6 w-6 text-[#85BBD6]" />
                No messages yet. Start a conversation directly with your delivery desk.
              </div>
            ) : (
              <div className="space-y-3">
                {latestMessages.map((msg) => {
                  const isClient = (msg.sender || "").toLowerCase() === "client";
                  return (
                    <div
                      key={msg.id}
                      className={`rounded-2xl px-4 py-2.5 text-xs ${
                        isClient ? "bg-[#F8E8EF] ml-4" : "bg-[#E5F3FA] mr-4"
                      }`}
                    >
                      <p className="font-bold text-[#24262B] truncate">{msg.subject}</p>
                      <p className="mt-0.5 text-[#4a3e36] line-clamp-2">{msg.body}</p>
                      <p className="mt-1 text-[10px] text-[#85858D]">
                        {isClient ? "You" : "AYMO Delivery"} ·{" "}
                        {new Date(msg.created_at).toLocaleString()}
                      </p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <Link
            to="/clients/chat"
            className="mt-4 w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] hover:bg-[#E5F3FA] py-2 text-xs font-semibold text-[#24262B] transition-colors"
          >
            <MessageSquare className="h-3.5 w-3.5 text-[#85BBD6]" />
            <span>Open Delivery Room</span>
          </Link>
        </div>
      </div>

      {/* ── ACTIVE SPRINTS & DELIVERABLES ── */}
      <div className="rounded-2xl bg-white p-6 border border-[#ECEBE8] shadow-xs">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="font-heading text-base font-bold text-[#24262B]">Active Sprints &amp; Deliverables</h2>
            <p className="text-xs text-[#85858D]">Projects registered for your account</p>
          </div>
          <Link
            to="/clients/projects"
            className="rounded-full bg-[#E5F3FA] hover:bg-[#D4EAF5] px-3.5 py-1 text-xs font-semibold text-[#24262B] transition-colors"
          >
            All Projects ({projects.length})
          </Link>
        </div>

        {projects.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#85858D]">
            <FolderKanban className="mx-auto mb-2 h-6 w-6 text-[#85BBD6]" />
            <p>No active project scopes found.</p>
            <button
              type="button"
              onClick={() => setShowProjectModal(true)}
              className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#24262B] px-4 py-1.5 text-xs font-medium text-white shadow-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Start First Project
            </button>
          </div>
        ) : (
          <div className="divide-y divide-[#ECEBE8]">
            {projects.slice(0, 4).map((p) => (
              <div key={p.id} className="py-4 flex flex-wrap items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-heading text-sm font-bold text-[#24262B] truncate">{p.title}</h3>
                    <span className="rounded-full bg-[#E5F3FA] border border-[#85BBD6]/30 px-2 py-0.5 text-[10px] font-semibold text-[#24262B] capitalize">
                      {p.status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#85858D] truncate">
                    {p.summary || p.service || "Project delivery"} · {Number(p.progress || 0)}% complete
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {p.due_date && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadIcsFile(p.title, {
                          id: p.id,
                          title: p.title,
                          ...(p.summary ? { description: p.summary } : {}),
                          dueDate: p.due_date,
                        })
                      }
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] px-3 py-1.5 text-xs font-medium text-[#24262B] hover:bg-[#E5F3FA] transition-colors"
                    >
                      <Calendar className="h-3.5 w-3.5 text-[#85BBD6]" />
                      <span>Add to Calendar</span>
                    </button>
                  )}
                  <Link
                    to="/clients/projects"
                    className="grid h-8 w-8 place-items-center rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] hover:bg-[#E5F3FA] text-[#85858D] hover:text-[#24262B] transition-colors"
                    aria-label={`View ${p.title}`}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── PENDING MILESTONE APPROVALS ── */}
      {pendingMilestones.length > 0 && (
        <div className="rounded-2xl bg-white p-6 border border-[#ECEBE8] shadow-xs">
          <div className="mb-4">
            <h2 className="font-heading text-base font-bold text-[#24262B]">Pending Deliverable Sign-Offs</h2>
            <p className="text-xs text-[#85858D]">Review completed deliverables to grant approval</p>
          </div>
          <div className="space-y-3">
            {pendingMilestones.slice(0, 4).map((m) => (
              <div
                key={m.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] p-4"
              >
                <div>
                  <p className="text-sm font-semibold text-[#24262B]">{m.title}</p>
                  {m.due_date && (
                    <p className="text-xs text-[#85858D]">
                      Target Date: {new Date(m.due_date).toLocaleDateString()}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void handleApproveMilestone(m.id, m.title)}
                  disabled={approvingMilestoneId === m.id}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#638D79] hover:bg-[#638D79]/90 px-4 py-1.5 text-xs font-semibold text-white shadow-xs disabled:opacity-60"
                >
                  {approvingMilestoneId === m.id ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  )}
                  <span>Sign Off &amp; Approve</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── REAL OFFICIAL INVOICES ── */}
      <div className="rounded-2xl bg-white p-6 border border-[#ECEBE8] shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-heading text-base font-bold text-[#24262B]">Official Invoices</h2>
          <Link
            to="/clients/billing"
            className="rounded-full bg-[#E5F3FA] hover:bg-[#D4EAF5] px-3 py-1 text-xs font-semibold text-[#24262B] transition-colors"
          >
            All Invoices ({invoices.length})
          </Link>
        </div>

        {invoices.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#ECEBE8] bg-[#FAFAF8] p-6 text-center text-xs text-[#85858D]">
            <ReceiptText className="mx-auto mb-2 h-6 w-6 text-[#85BBD6]" />
            No invoices issued yet. Accepted proposals automatically generate an invoice here.
          </div>
        ) : (
          <div className="divide-y divide-[#ECEBE8]">
            {invoices.slice(0, 4).map((inv) => {
              const due = Math.max(0, Number(inv.total || 0) - Number(inv.amount_paid || 0));
              const isPaid = due <= 0 || inv.status === "paid";
              return (
                <div key={inv.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-[#24262B]">Invoice {inv.number}</p>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                          isPaid ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {isPaid ? "paid" : inv.status}
                      </span>
                    </div>
                    <p className="text-xs text-[#85858D]">
                      {new Date(inv.created_at).toLocaleDateString()} ·{" "}
                      {formatMoneySymbol(inv.currency, inv.total)}
                      {due > 0 ? ` · Due ${formatMoneySymbol(inv.currency, due)}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedInvoice({
                        id: inv.id,
                        number: inv.number,
                        client_name: client.name,
                        client_company: client.company,
                        client_email: client.email,
                        currency: inv.currency || "USD",
                        status: inv.status,
                        items:
                          Array.isArray(inv.items) && inv.items.length > 0
                            ? inv.items
                            : [
                                {
                                  name: inv.notes || "Professional Software & Digital Services",
                                  price: Number(inv.total || 0),
                                  qty: 1,
                                },
                              ],
                        subtotal: inv.subtotal,
                        tax: inv.tax,
                        total: Number(inv.total || 0),
                        amount_paid: Number(inv.amount_paid || 0),
                        due_date: inv.due_date,
                        created_at: inv.created_at,
                        notes: inv.notes,
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#ECEBE8] bg-[#FAFAF8] hover:bg-[#E5F3FA] px-3 py-1.5 text-xs font-medium text-[#24262B] transition-colors"
                  >
                    <Eye className="h-3.5 w-3.5 text-[#85BBD6]" />
                    <span>View Invoice</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {showProjectModal && (
        <ProjectRequestModal
          clientId={client.id}
          clientName={client.name}
          isOpen={showProjectModal}
          onClose={() => setShowProjectModal(false)}
          onCreated={() => {
            setShowProjectModal(false);
            reloadProjects();
            reloadActivities();
          }}
        />
      )}

      {selectedInvoice && (
        <InvoiceModal invoice={selectedInvoice} onClose={() => setSelectedInvoice(null)} />
      )}
    </div>
  );
}
