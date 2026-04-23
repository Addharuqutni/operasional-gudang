import { cn } from "../../lib/utils";
import type { HTMLAttributes, ReactNode } from "react";

export function Dialog({ open, children }: { open: boolean; children: ReactNode }) {
  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/60 p-4">
      {children}
    </div>
  );
}

export function DialogContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("w-full max-w-lg rounded-lg border border-border bg-panel p-5", className)} {...props} />;
}

export function DialogHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mb-3", className)} {...props} />;
}

export function DialogTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("font-display text-2xl uppercase tracking-[0.08em] text-ink", className)} {...props} />;
}
