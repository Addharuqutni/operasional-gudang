import { useEffect } from "react";
import { useToastStore } from "../../store/toast-store";
import { cn } from "../../lib/utils";

export function ToastViewport() {
  const items = useToastStore((state) => state.items);
  const dismiss = useToastStore((state) => state.dismiss);

  useEffect(() => {
    const timers = items.map((item) =>
      setTimeout(() => {
        dismiss(item.id);
      }, 3000)
    );

    return () => {
      timers.forEach((timer) => clearTimeout(timer));
    };
  }, [items, dismiss]);

  if (!items.length) {
    return null;
  }

  return (
    <div className="fixed right-4 top-4 z-50 space-y-2">
      {items.map((item) => (
        <div
          key={item.id}
          className={cn(
            "w-[320px] rounded-lg border p-3 shadow-panel",
            item.tone === "success" && "border-signal/50 bg-[#0f2522]",
            item.tone === "warning" && "border-warning/50 bg-[#2b2414]",
            item.tone === "error" && "border-danger/50 bg-[#2d1717]",
            item.tone === "default" && "border-border bg-panel"
          )}
        >
          <p className="text-sm font-semibold text-ink">{item.title}</p>
          {item.description ? <p className="mt-1 text-xs text-muted">{item.description}</p> : null}
        </div>
      ))}
    </div>
  );
}
