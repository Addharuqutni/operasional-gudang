import { createContext, useContext } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "../../lib/utils";

interface TabsContextValue {
  value: string;
  onChange: (value: string) => void;
}

const TabsContext = createContext<TabsContextValue | null>(null);

export function Tabs({ value, onValueChange, children }: { value: string; onValueChange: (value: string) => void; children: ReactNode }) {
  return <TabsContext.Provider value={{ value, onChange: onValueChange }}>{children}</TabsContext.Provider>;
}

export function TabsList({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("inline-flex rounded-md border border-border bg-surface/50 p-1", className)} {...props} />;
}

export function TabsTrigger({ value, className, children }: { value: string; className?: string; children: ReactNode }) {
  const context = useContext(TabsContext);
  if (!context) {
    return null;
  }
  const active = context.value === value;
  return (
    <button
      type="button"
      onClick={() => context.onChange(value)}
      className={cn(
        "rounded px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.08em] transition-colors",
        active ? "bg-accent text-white" : "text-muted hover:text-ink",
        className
      )}
    >
      {children}
    </button>
  );
}

export function TabsContent({ value, children, className }: { value: string; children: ReactNode; className?: string }) {
  const context = useContext(TabsContext);
  if (!context || context.value !== value) {
    return null;
  }
  return <div className={className}>{children}</div>;
}
