import type { BadgeTone } from "@/lib/format";

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  withDot?: boolean;
  className?: string;
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  emerald: "bg-emerald-50 text-emerald-800 border-emerald-200",
  amber: "bg-amber-50 text-amber-800 border-amber-200",
  zinc: "bg-zinc-100 text-zinc-700 border-zinc-200",
  rose: "bg-rose-50 text-rose-800 border-rose-200",
  blue: "bg-blue-50 text-blue-800 border-blue-200",
};

const DOT_CLASSES: Record<BadgeTone, string> = {
  emerald: "bg-emerald-600",
  amber: "bg-amber-600",
  zinc: "bg-zinc-500",
  rose: "bg-rose-600",
  blue: "bg-blue-600",
};

export function StatusBadge({
  label,
  tone = "zinc",
  withDot = false,
  className = "",
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONE_CLASSES[tone]} ${className}`}
    >
      {withDot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${DOT_CLASSES[tone]}`}
          aria-hidden="true"
        />
      )}
      {label}
    </span>
  );
}
