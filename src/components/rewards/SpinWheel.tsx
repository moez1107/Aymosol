import { useMemo, useRef, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";

export interface SpinWheelSlice {
  id: string;
  label: string;
  shortLabel: string;
  colorHex: string;
}

interface SpinWheelProps {
  slices: SpinWheelSlice[];
  spinning?: boolean;
  disabled?: boolean;
  buttonLabel?: string;
  previewMode?: boolean;
  /** Async handler that calls server API and returns exact winning slice index */
  onRequestSpin: () => Promise<{ ok: boolean; prizeIndex?: number; error?: string }>;
  onSpinComplete?: () => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArcWedge(cx: number, cy: number, r: number, startAngle: number, endAngle: number) {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return `M ${cx} ${cy} L ${start.x} ${start.y} A ${r} ${r} 0 ${largeArc} 0 ${end.x} ${end.y} Z`;
}

export function SpinWheel({
  slices,
  disabled = false,
  buttonLabel = "SPIN NOW",
  previewMode = false,
  onRequestSpin,
  onSpinComplete,
}: SpinWheelProps) {
  const [rotation, setRotation] = useState(0);
  const [isAnimating, setIsAnimating] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);
  const currentRotationRef = useRef(0);

  const count = Math.max(2, slices.length);
  const sliceAngle = 360 / count;

  const wedges = useMemo(() => {
    return slices.map((slice, idx) => {
      const start = idx * sliceAngle;
      const end = start + sliceAngle;
      const mid = start + sliceAngle / 2;
      const labelPos = polarToCartesian(160, 160, 102, mid);
      return {
        slice,
        path: describeArcWedge(160, 160, 148, start, end),
        mid,
        labelPos,
      };
    });
  }, [slices, sliceAngle]);

  async function handleSpinClick() {
    if (disabled || isAnimating || isRequesting || previewMode) return;
    setIsRequesting(true);
    try {
      const res = await onRequestSpin();
      if (!res.ok || typeof res.prizeIndex !== "number") {
        setIsRequesting(false);
        return;
      }

      const targetIdx = Math.max(0, Math.min(count - 1, res.prizeIndex));
      const sliceCenterAngle = targetIdx * sliceAngle + sliceAngle / 2;
      // Rotate so sliceCenterAngle lands directly under the 0deg (12 o'clock) pointer
      const desiredOffset = (360 - sliceCenterAngle) % 360;
      const currentMod = ((currentRotationRef.current % 360) + 360) % 360;
      const deltaToTarget = (desiredOffset - currentMod + 360) % 360;
      const nextRotation = currentRotationRef.current + 360 * 6 + deltaToTarget;

      currentRotationRef.current = nextRotation;
      setIsRequesting(false);
      setIsAnimating(true);
      setRotation(nextRotation);

      setTimeout(() => {
        setIsAnimating(false);
        onSpinComplete?.();
      }, 4700);
    } catch {
      setIsRequesting(false);
    }
  }

  return (
    <div className="flex flex-col items-center">
      <div className="relative mx-auto w-full max-w-[340px] select-none sm:max-w-[380px]">
        {/* Top Pointer Triangle */}
        <div
          aria-hidden="true"
          className="absolute left-1/2 top-0 z-20 -translate-x-1/2 -translate-y-1 drop-shadow-[0_4px_8px_rgba(30,27,75,0.45)]"
        >
          <svg width="32" height="36" viewBox="0 0 32 36">
            <path d="M16 34 L3 6 Q16 0 29 6 Z" fill="#ffffff" stroke="#1e1b4b" strokeWidth="2.5" />
          </svg>
        </div>

        {/* Outer Decorative Ring */}
        <div className="relative aspect-square w-full rounded-full border-[6px] border-white bg-[#1e1b4b] p-1.5 shadow-[0_24px_60px_-18px_rgba(30,27,75,0.45),0_0_0_2px_rgba(124,58,237,0.3)]">
          <svg
            viewBox="0 0 320 320"
            className="h-full w-full"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: isAnimating
                ? "transform 4.6s cubic-bezier(0.12, 0.85, 0.16, 1)"
                : "none",
            }}
          >
            {wedges.map((w) => (
              <g key={w.slice.id}>
                <path
                  d={w.path}
                  fill={w.slice.colorHex}
                  stroke="#ffffff"
                  strokeWidth="2.5"
                />
                <text
                  x={w.labelPos.x}
                  y={w.labelPos.y}
                  fill="#ffffff"
                  fontSize="11.5"
                  fontWeight="800"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${w.mid} ${w.labelPos.x} ${w.labelPos.y})`}
                  style={{ fontFamily: "Plus Jakarta Sans, Manrope, sans-serif", letterSpacing: "0.02em" }}
                >
                  {w.slice.shortLabel}
                </text>
              </g>
            ))}
            <circle cx="160" cy="160" r="38" fill="#1e1b4b" stroke="#ffffff" strokeWidth="4" />
          </svg>

          {/* Center Spin Button */}
          <button
            type="button"
            onClick={handleSpinClick}
            disabled={disabled || isAnimating || isRequesting || previewMode}
            className="absolute left-1/2 top-1/2 z-10 grid size-[74px] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white/80 bg-gradient-to-br from-[#7C3AED] to-[#4F46E5] text-center text-[11px] font-black leading-tight text-white shadow-xl transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-70 sm:size-[82px] sm:text-xs"
          >
            {isRequesting ? (
              <Loader2 className="size-5 animate-spin" />
            ) : isAnimating ? (
              <Sparkles className="size-5 animate-spin" />
            ) : (
              <span>{buttonLabel}</span>
            )}
          </button>
        </div>
      </div>

      {!previewMode && (
        <button
          type="button"
          onClick={handleSpinClick}
          disabled={disabled || isAnimating || isRequesting}
          className="mt-6 inline-flex h-12 items-center justify-center gap-2 rounded-full bg-[#1e1b4b] px-8 text-sm font-extrabold text-white shadow-lg transition hover:bg-primary disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isRequesting ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Preparing Spin...
            </>
          ) : isAnimating ? (
            "Spinning..."
          ) : (
            <>
              <Sparkles className="size-4" />
              Spin to Win Reward
            </>
          )}
        </button>
      )}
    </div>
  );
}
