import { createFileRoute } from "@tanstack/react-router";
import { CrudTable } from "@/components/admin/CrudTable";
import { calculateLeadScore } from "@/lib/growth-ops-helpers";

export const Route = createFileRoute("/_authenticated/admin/crm")({
  component: () => (
    <CrudTable
      table="leads"
      title="CRM — Leads pipeline"
      orderBy={{ column: "created_at", ascending: false }}
      defaults={{ stage: "new", priority: "medium", source: "manual", value_usd: 0 }}
      fields={[
        { section: "Contact", name: "name", label: "Name", type: "text", required: true },
        { name: "email", label: "Email", type: "text", required: true },
        { name: "phone", label: "Phone", type: "text" },
        { name: "company", label: "Company", type: "text" },

        { section: "Deal", name: "service", label: "Service interest", type: "text" },
        { name: "source", label: "Source", type: "select", options: ["manual", "website", "booking", "quote", "calculator", "audit", "referral", "ads", "social"] },
        { name: "value_usd", label: "Deal value (USD)", type: "number" },
        { name: "stage", label: "Pipeline stage", type: "select", options: ["new", "contacted", "qualified", "proposal", "won", "lost"] },
        { name: "priority", label: "Priority", type: "select", options: ["low", "medium", "high"] },
        { name: "next_follow_up", label: "Next follow-up (YYYY-MM-DD)", type: "text" },
        { name: "notes", label: "Notes", type: "textarea" },
      ]}
      listColumns={[
        { key: "created_at", label: "Added", render: (r) => new Date(String(r["created_at"])).toLocaleDateString() },
        {
          key: "lead_score",
          label: "Score",
          render: (r) => {
            const res = calculateLeadScore({
              email: r["email"] ? String(r["email"]) : "",
              phone: r["phone"] ? String(r["phone"]) : "",
              company: r["company"] ? String(r["company"]) : "",
              source: r["source"] ? String(r["source"]) : "",
              stage: r["stage"] ? String(r["stage"]) : "",
              valueUsd: Number(r["value_usd"] ?? 0),
              notes: r["notes"] ? String(r["notes"]) : "",
            });
            const tone =
              res.temperature === "hot"
                ? "bg-rose-500/10 text-rose-700 border-rose-200"
                : res.temperature === "warm"
                  ? "bg-amber-500/10 text-amber-700 border-amber-200"
                  : "bg-slate-500/10 text-slate-600 border-slate-200";
            const label =
              res.temperature === "hot"
                ? "HOT"
                : res.temperature === "warm"
                  ? "WARM"
                  : "COLD";
            return (
              <span
                title={res.reasons.length > 0 ? res.reasons.join(" · ") : "Baseline inbound score"}
                className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-bold tracking-wide ${tone}`}
              >
                {label} · {res.score}
              </span>
            );
          },
        },
        { key: "name", label: "Name" },
        { key: "email", label: "Email" },
        { key: "service", label: "Service" },
        { key: "source", label: "Source" },
        { key: "value_usd", label: "Value", render: (r) => `$${Number(r["value_usd"] ?? 0).toLocaleString()}` },
        { key: "stage", label: "Stage" },
        { key: "priority", label: "Priority" },
      ]}
    />
  ),
});
