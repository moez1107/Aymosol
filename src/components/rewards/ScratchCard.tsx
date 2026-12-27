import { useEffect, useRef, useState } from "react";
import { Check, Copy, Gift, Loader2 } from "lucide-react";
import { toast } from "sonner";

interface ScratchCardProps {
  alreadyScratched: boolean;
  existingReward?: { label: string; couponCode: string; discountPct: number } | null;
  onScratchComplete: () => Promise<{
    ok: boolean;
    scratch?: { label: string; couponCode: string; discountPct: number };
    error?: string;
  }>;
}

export function ScratchCard({
  alreadyScratched,
  existingReward,
  onScratchComplete,
}: ScratchCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const revealedRef = useRef(alreadyScratched);
  const [revealed, setRevealed] = useState(alreadyScratched);
  const [loading, setLoading] = useState(false);
  const [reward, setReward] = useState(existingReward ?? null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (existingReward) setReward(existingReward);
    if (alreadyScratched) {
      setRevealed(true);
      revealedRef.current = true;
    }
  }, [alreadyScratched, existingReward]);

  useEffect(() => {
    if (revealed) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    grad.addColorStop(0, "#1e1b4b");
    grad.addColorStop(0.5, "#6d28d9");
    grad.addColorStop(1, "#312e81");
    ctx.globalCompositeOperation = "source-over";
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.fillStyle = "rgba(255,255,255,0.16)";
    for (let i = 0; i < 6; i++) {
      ctx.beginPath();
      ctx.arc(40 + i * 55, (i % 2 === 0 ? 35 : 95), 22, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = "#ffffff";
    ctx.font = "800 16px Plus Jakarta Sans, Manrope, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SCRATCH HERE TO REVEAL", canvas.width / 2, canvas.height / 2 - 4);
    ctx.fillStyle = "rgba(221,214,254,0.9)";
    ctx.font = "600 11px Manrope, sans-serif";
    ctx.fillText("Drag mouse or finger across the card", canvas.width / 2, canvas.height / 2 + 16);
  }, [revealed]);

  async function triggerUnlock() {
    if (revealedRef.current || loading) return;
    revealedRef.current = true;
    setLoading(true);
    try {
      const res = await onScratchComplete();
      if (res.ok && res.scratch) {
        setReward(res.scratch);
        setRevealed(true);
        toast.success(`Unlocked: ${res.scratch.label}`);
      } else {
        revealedRef.current = false;
        toast.error(res.error || "Could not unlock scratch reward.");
      }
    } finally {
      setLoading(false);
    }
  }

  function scratchAt(clientX: number, clientY: number) {
    if (revealedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fill();

    // Estimate cleared percentage
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    let cleared = 0;
    const stride = 16;
    for (let i = 3; i < imgData.length; i += 4 * stride) {
      if ((imgData[i] ?? 255) < 128) cleared += 1;
    }
    const ratio = cleared / (imgData.length / (4 * stride));
    if (ratio > 0.35) {
      void triggerUnlock();
    }
  }

  async function copyCoupon() {
    if (!reward?.couponCode) return;
    try {
      await navigator.clipboard.writeText(reward.couponCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
      toast.success("Scratch voucher copied!");
    } catch {
      toast.error("Please select and copy manually.");
    }
  }

  return (
    <div className="ios-glass-card rounded-3xl p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
            <Gift className="size-4.5" />
          </div>
          <div>
            <h3 className="font-display text-base font-extrabold text-espresso">
              Daily Scratch Card
            </h3>
            <p className="text-xs text-muted-foreground">
              Reveal an instant bonus discount once every 24 hours.
            </p>
          </div>
        </div>
      </div>

      <div className="relative mt-4 h-[132px] w-full overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-[#f5f3ff] via-white to-[#eef2ff]">
        <div className="flex h-full flex-col items-center justify-center p-4 text-center">
          {loading ? (
            <Loader2 className="size-6 animate-spin text-primary" />
          ) : reward ? (
            <>
              <p className="text-xs font-bold text-emerald-700">{reward.label}</p>
              <div className="mt-2 flex items-center gap-2">
                <span className="rounded-xl border border-primary/25 bg-white px-3.5 py-1.5 font-mono text-sm font-black text-espresso">
                  {reward.couponCode}
                </span>
                <button
                  type="button"
                  onClick={copyCoupon}
                  className="grid size-9 place-items-center rounded-xl bg-espresso text-white hover:bg-cocoa"
                  aria-label="Copy scratch voucher code"
                >
                  {copied ? <Check className="size-4 text-emerald-300" /> : <Copy className="size-4" />}
                </button>
              </div>
            </>
          ) : (
            <p className="text-xs font-semibold text-muted-foreground">
              Keep scratching to unlock your bonus voucher!
            </p>
          )}
        </div>

        {!revealed && (
          <canvas
            ref={canvasRef}
            width={360}
            height={132}
            className="absolute inset-0 h-full w-full cursor-pointer touch-none"
            onPointerDown={(e) => {
              drawingRef.current = true;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (!drawingRef.current) return;
              scratchAt(e.clientX, e.clientY);
            }}
            onPointerUp={() => {
              drawingRef.current = false;
            }}
            onPointerLeave={() => {
              drawingRef.current = false;
            }}
          />
        )}
      </div>

      {!revealed && (
        <button
          type="button"
          onClick={() => void triggerUnlock()}
          disabled={loading}
          className="mt-3 w-full text-center text-xs font-bold text-primary hover:underline"
        >
          Tap here to reveal instantly
        </button>
      )}
    </div>
  );
}
