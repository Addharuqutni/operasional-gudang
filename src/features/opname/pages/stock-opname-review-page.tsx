import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { stockOpnameRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { Badge, DataTable } from "../../../components/ui";
import type { StockOpnameSession } from "../../../types/domain";
import { ResourceState } from "../../shared/components/resource-state";
import { useAsyncResource } from "../../shared/hooks/use-async-resource";

export function StockOpnameReviewPage() {
  const state = useAsyncResource(() => stockOpnameRepository.sessions(), [] as StockOpnameSession[]);

  const columns = useMemo<ColumnDef<StockOpnameSession>[]>(
    () => [
      { accessorKey: "code", header: "Session" },
      { accessorKey: "createdBy", header: "Created By" },
      { accessorKey: "createdAt", header: "Created At" },
      { accessorKey: "status", header: "Status", cell: (ctx) => <Badge tone={ctx.row.original.status === "CLOSED" ? "good" : ctx.row.original.status === "SUBMITTED" ? "warn" : "neutral"}>{ctx.row.original.status}</Badge> },
      {
        id: "lineCount",
        header: "Lines",
        cell: (ctx) => ctx.row.original.lines.length
      }
    ],
    []
  );

  return (
    <section>
      <PageHeader title="Stock Opname Review" subtitle="Review sesi stock opname lintas gudang untuk admin." />
      <ResourceState loading={state.isLoading} error={state.error} warning={state.warning} onRetry={state.reload} empty={!state.data.length}>
        <DataTable columns={columns} data={state.data} getSearchValue={(item) => `${item.code} ${item.createdBy} ${item.status}`} />
      </ResourceState>
    </section>
  );
}
