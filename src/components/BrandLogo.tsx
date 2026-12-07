import Link from "next/link";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  variant?: "full" | "mark";
  inverted?: boolean;
  showSubtext?: boolean;
  href?: string;
  className?: string;
}

const SIZE_MAP = {
  sm: { box: 28, text: "text-base", sub: "text-[10px]" },
  md: { box: 36, text: "text-xl", sub: "text-[11px]" },
  lg: { box: 48, text: "text-2xl", sub: "text-xs" },
} as const;

export function BrandLogo({
  size = "md",
  variant = "full",
  inverted = false,
  showSubtext = false,
  href = "/",
  className = "",
}: BrandLogoProps) {
  const dimensions = SIZE_MAP[size];
  const bgFill = inverted ? "#FFFFFF" : "#0F0F12";
  const fgFill = inverted ? "#0F0F12" : "#FFFFFF";

  const content = (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={dimensions.box}
        height={dimensions.box}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect x="2" y="2" width="32" height="32" rx="10" fill={bgFill} />
        {/* نقطتان في الأعلى */}
        <circle cx="14.5" cy="9.5" r="2" fill={fgFill} />
        <circle cx="21.5" cy="9.5" r="2" fill={fgFill} />
        {/* الكتلة الهندسية الوسطى (إطار العدسة المتوازن) */}
        <rect
          x="9.5"
          y="14"
          width="17"
          height="8"
          rx="4"
          stroke={fgFill}
          strokeWidth="2.4"
        />
        {/* نقطتان في الأسفل */}
        <circle cx="14.5" cy="26.5" r="2" fill={fgFill} />
        <circle cx="21.5" cy="26.5" r="2" fill={fgFill} />
      </svg>

      {variant === "full" && (
        <span className="flex flex-col leading-none">
          <span
            className={`font-bold tracking-tight ${dimensions.text} ${
              inverted ? "text-white" : "text-ink-primary"
            }`}
          >
            تصويرك
          </span>
          {showSubtext && (
            <span
              className={`font-mono uppercase tracking-widest mt-0.5 ${dimensions.sub} ${
                inverted ? "text-zinc-400" : "text-ink-muted"
              }`}
            >
              Taswerak
            </span>
          )}
        </span>
      )}
    </span>
  );

  if (!href) {
    return content;
  }

  return (
    <Link
      href={href}
      aria-label="تصويرك — الصفحة الرئيسية"
      className="inline-flex items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink-primary focus-visible:ring-offset-2"
    >
      {content}
    </Link>
  );
}
