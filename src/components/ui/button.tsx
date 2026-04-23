import type { ButtonHTMLAttributes } from "react";
import { cn } from "../../lib/utils";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "default" | "secondary" | "ghost" | "destructive";
}

export function Button({ className, variant = "default", ...props }: ButtonProps) {
  const variantClass: Record<NonNullable<ButtonProps["variant"]>, string> = {
    default: "bg-accent text-white hover:bg-[#d95020]",
    secondary: "bg-signal text-surface hover:bg-[#0c8c77]",
    ghost: "border border-border bg-transparent text-ink hover:bg-white/5",
    destructive: "bg-danger text-white hover:bg-[#c43f3f]"
  };

  return (
    <button
      className={cn(
        "inline-flex h-10 items-center justify-center rounded-md px-4 text-sm font-semibold tracking-wide transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        variantClass[variant],
        className
      )}
      {...props}
    />
  );
}
