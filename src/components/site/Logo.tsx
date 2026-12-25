export function Logo({
  className = "h-10 w-auto",
  variant = "default",
  showText = true,
}: {
  className?: string;
  variant?: "default" | "light";
  showText?: boolean;
}) {
  const isLight = variant === "light";

  return (
    <span
      className={`
        inline-flex
        items-center
        gap-2.5
        shrink-0
        ${isLight ? "text-white" : "text-espresso"}
      `}
    >
      <img
        src="/aymo-logo.webp"
        alt={showText ? "" : "AYMO DIGITAL"}
        width={114}
        height={125}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className={`
          ${className}
          shrink-0
          rounded-md
          object-contain
        `}
      />

      {showText && (
        <span
          className="
            whitespace-nowrap
            font-display
            text-lg
            font-bold
            leading-none
            tracking-tight
            sm:text-xl
          "
        >
          AYMO{" "}
          <span
            className="
              font-medium
              text-cocoa
            "
          >
            DIGITAL
          </span>
        </span>
      )}
    </span>
  );
}
