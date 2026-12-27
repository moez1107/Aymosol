import { useEffect, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { ArrowRight, History, X } from "lucide-react";
import { clearJourneyItem, loadJourneyItem, type SavedJourneyItem } from "@/lib/continuity";

const EXCLUDED_PREFIXES = [
  "/admin",
  "/clients",
  "/staff",
  "/portal",
  "/portal-demo",
  "/brief",
  "/invoice",
  "/proposal",
  "/api",
];

export function ResumeContinuityBar() {
  const { pathname } = useLocation();
  const [item, setItem] = useState<SavedJourneyItem | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const isExcluded = EXCLUDED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));

  useEffect(() => {
    if (isExcluded) {
      setItem(null);
      return;
    }
    const saved = loadJourneyItem();
    if (saved && saved.href !== pathname) {
      setItem(saved);
    } else {
      setItem(null);
    }
  }, [pathname, isExcluded]);

  if (isExcluded || dismissed || !item) return null;

  return (
    <div className="fixed right-4 bottom-4 z-40 max-w-sm rounded-2xl border border-[#ECEBE8] bg-white/95 p-3.5 shadow-lg backdrop-blur-md print:hidden">
      <div className="flex items-start gap-3">
        <div className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#E5F3FA] text-[#2D6E92]">
          <History className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-[#85858D]">
            Continue where you left off
          </p>
          <p className="truncate text-xs font-bold text-[#24262B]">{item.label}</p>
          {item.summary && (
            <p className="mt-0.5 truncate text-[11px] text-[#85858D]">{item.summary}</p>
          )}
          <div className="mt-2 flex items-center gap-3">
            <Link
              to={item.href as "/"}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2D6E92] hover:underline"
            >
              Resume <ArrowRight className="h-3 w-3" />
            </Link>
            <button
              type="button"
              onClick={() => {
                clearJourneyItem();
                setItem(null);
              }}
              className="text-[11px] text-[#85858D] hover:text-[#24262B]"
            >
              Clear
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss resume prompt"
          className="rounded-lg p-1 text-[#85858D] hover:bg-[#FAFAF8] hover:text-[#24262B]"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
