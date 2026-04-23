import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { stockOpnameRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { Badge, DataTable } from "../../../components/ui";
import { ResourceState } from "../../shared/components/resource-state";
import { useAsyncResource } from "../../shared/hooks/use-async-resource";

interface DiscrepancyRow {
  sessionCode: string;
  skuCode: string;
  locationCode: string;
  difference: number;
  requiresApproval: boolean;
}

export function DiscrepancyReviewPage() {
  const state = useAsyncResource(() => stockOpnameRepository.sessions(), []);

  const rows = useMemo<DiscrepancyRow[]>(() => {
    return state.data.flatMap((session) =>
      session.lines
        .filter((line) => line.difference !== 0)
        .map((line) => ({
          sessionCode: session.code,
          skuCode: line.skuCode,
          locationCode: line.locationCode,
          difference: line.difference,
          requiresApproval: Math.abs(line.difference) > 5
        }))
    );
  }, [state.data]);

  const columns = useMemo<ColumnDef<DiscrepancyRow>[]>(
    () => [
      { accessorKey: "sessionCode", header: "Session" },
      { accessorKey: "skuCode", header: "SKU" },
      { accessorKey: "locationCode", header: "Location" },
      { accessorKey: "difference", header: "Difference" },
      { accessorKey: "requiresApproval", header: "Approval", cell: (ctx) => <Badge tone={ctx.row.original.requiresApproval ? "danger" : "warn"}>{ctx.row.original.requiresApproval ? "Required" : "Not Required"}</Badge> }
    ],
    []
  );

  return (
    <section>
      <PageHeader title="Discrepancy Review" subtitle="Panel discrepancy stock opname untuk monitoring selisih dan threshold approval." />
      <ResourceState loading={state.isLoading} error={state.error} warning={state.warning} onRetry={state.reload} empty={!rows.length}>
        <DataTable columns={columns} data={rows} getSearchValue={(item) => `${item.sessionCode} ${item.skuCode} ${item.locationCode}`} />
      </ResourceState>
    </section>
  );
}
