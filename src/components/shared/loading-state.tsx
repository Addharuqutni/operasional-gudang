export function LoadingState({ label = "Memuat data..." }: { label?: string }) {
  return <div className="rounded-lg border border-border bg-surface/30 p-4 text-sm text-muted">{label}</div>;
}
