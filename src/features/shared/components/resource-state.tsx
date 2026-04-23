import { Button } from "../../../components/ui";
import { EmptyState } from "../../../components/shared/empty-state";
import { FallbackNotice } from "../../../components/shared/fallback-notice";
import { LoadingState } from "../../../components/shared/loading-state";
import type { ReactNode } from "react";

interface ResourceStateProps {
  loading: boolean;
  error: string | null;
  warning?: string;
  onRetry?: () => void;
  empty?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  children: ReactNode;
}

export function ResourceState({
  loading,
  error,
  warning,
  onRetry,
  empty,
  emptyTitle = "Data kosong",
  emptyDescription = "Tidak ada data untuk ditampilkan.",
  children
}: ResourceStateProps) {
  if (loading) {
    return <LoadingState />;
  }

  if (error) {
    return (
      <div className="rounded-lg border border-danger/60 bg-danger/10 p-4">
        <p className="text-sm font-semibold text-[#ffcbcb]">{error}</p>
        {onRetry ? (
          <Button variant="ghost" className="mt-3 h-8 px-3 text-xs" onClick={onRetry}>
            Coba Lagi
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <>
      <FallbackNotice warning={warning} />
      {empty ? <EmptyState title={emptyTitle} description={emptyDescription} /> : children}
    </>
  );
}
