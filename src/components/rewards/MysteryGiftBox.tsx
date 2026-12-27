import { useState } from "react";
import { toast } from "sonner";
import { Check, Clock, Copy, Gift, Loader2, Sparkles } from "lucide-react";
import type { GiftBoxRecord } from "@/lib/rewards-helpers";

interface MysteryGiftBoxProps {
  headline: string;
  ready: boolean;
  nextBoxAt: string | null;
  latestBox: GiftBoxRecord | null;
  onOpenBox: (boxIndex: number) => Promise<{
    ok: boolean;
    error?: string;
    giftBox?: GiftBoxRecord;
  }>;
}

const BOX_STYLES = [
  "from-[#1e1b4b] to-[#4338ca]",
  "from-[#6d28d9] to-[#7C3AED]",
  "from-[#0f172a] to-[#5b21b6]",
];

export function MysteryGiftBox({
  headline,
  ready,
  nextBoxAt,
  latestBox,
  onOpenBox,
}: MysteryGiftBoxProps) {
  const [openingIdx, setOpeningIdx] = useState<number | null>(null);
  const [revealed, setRevealed] = useState<GiftBoxRecord | null>(null);
  const [copied, setCopied] = useState(false);

  const activeReward = revealed || (!ready ? latestBox : null);

  async function handlePick(idx: number) {
    if (!ready || openingIdx !== null) return;
    setOpeningIdx(idx);
    try {
      const res = await onOpenBox(idx);
      if (!res.ok || !res.giftBox) {
        toast.error(res.error || "Could not open the Mystery Box.");
        return;
      }
      setRevealed(res.giftBox);
      toast.success(`Box #${idx + 1} unlocked: ${res.giftBox.prizeLabel}!`);
    } finally {
      setOpeningIdx(null);
    }
  }

  async function copyCoupon(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      toast.success("Mystery voucher copied!");
    } catch {
      toast.error("Please select and copy manually.");
    }
  }

  return (
    <div className="ios-glass-card rounded-3xl p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-[0.14em] text-primary">
            <Sparkles className="size-3.5" /> Bonus Interactive Reward
          </p>
          <h3 className="mt-0.5 font-display text-lg font-extrabold text-espresso">
            {headline || "Pick 1 Mystery Gift Box"}
          </h3>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {ready
              ? "Choose one of the 3 sealed boxes to reveal a verified voucher or free audit."
              : "Come back after cooldown to open your next Mystery Box."}
          </p>
        </div>
        {!ready && nextBoxAt && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[10px] font-bold text-slate-600 tabular-nums">
            <Clock className="size-3" />
            {new Date(nextBoxAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
          </span>
        )}
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3">
        {[0, 1, 2].map((idx) => {
          const isOpening = openingIdx === idx;
          const isWinner = activeReward?.boxIndex === idx && !ready;
          return (
            <button
              key={idx}
              type="button"
              disabled={!ready || openingIdx !== null}
              onClick={() => void handlePick(idx)}
              className={`group relative flex flex-col items-center justify-center rounded-2xl border p-4 text-white shadow-md transition-all duration-300 ${
                ready
                  ? `cursor-pointer border-white/30 bg-gradient-to-br ${BOX_STYLES[idx]} hover:-translate-y-1 hover:shadow-xl`
                  : isWinner
                    ? "border-emerald-300 bg-gradient-to-br from-emerald-600 to-teal-600"
                    : "cursor-not-allowed border-border bg-slate-200 text-slate-500 opacity-70"
              }`}
            >
              {isOpening ? (
                <Loader2 className="size-8 animate-spin" />
              ) : (
                <Gift className={`size-8 ${ready ? "transition-transform group-hover:scale-110" : ""}`} />
              )}
              <span className="mt-2 text-[11px] font-extrabold uppercase tracking-wider">
                {isWinner ? "Opened" : `Box #${idx + 1}`}
              </span>
            </button>
          );
        })}
      </div>

      {activeReward && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-primary/20 bg-violet-50/80 px-4 py-3 text-xs">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-wider text-primary">
              Mystery Reward Unlocked
            </p>
            <p className="font-extrabold text-espresso">{activeReward.prizeLabel}</p>
          </div>
          {activeReward.couponCode && (
            <button
              type="button"
              onClick={() => void copyCoupon(activeReward.couponCode)}
              className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-1.5 font-mono text-xs font-extrabold text-primary shadow-xs ring-1 ring-primary/20"
            >
              {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {activeReward.couponCode}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
