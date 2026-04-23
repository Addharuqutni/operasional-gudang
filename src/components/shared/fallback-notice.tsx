import { Badge } from "../ui";

export function FallbackNotice({ warning }: { warning?: string }) {
  if (!warning) {
    return null;
  }

  return (
    <div className="mb-3">
      <Badge tone="warn">{warning}</Badge>
    </div>
  );
}
