import type { HTMLAttributes } from "react";
import { cn } from "../../lib/utils";

interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: "neutral" | "good" | "warn" | "danger";
}

export function Badge({ className, tone = "neutral", ...props }: BadgeProps) {
  const toneClass = {
    neutral: "border-white/15 bg-white/10 text-ink",
    good: "border-signal/45 bg-signal/20 text-[#87f0dd]",
    warn: "border-warning/45 bg-warning/20 text-[#ffd782]",
    danger: "border-danger/45 bg-danger/20 text-[#ffb2b2]"
  };

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-md border px-2.5 py-1 text-xs font-semibold uppercase tracking-wide",
        toneClass[tone],
        className
      )}
      {...props}
    />
  );
}
