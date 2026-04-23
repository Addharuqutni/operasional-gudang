import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { inventoryRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { Badge, DataTable } from "../../../components/ui";
import type { PickingListItem } from "../../../types/domain";
import { ResourceState } from "../../shared/components/resource-state";
import { useAsyncResource } from "../../shared/hooks/use-async-resource";

export function PickingListPage() {
  const { data, isLoading, error, warning, reload } = useAsyncResource(
    () => inventoryRepository.pickingList(),
    [] as PickingListItem[]
  );

  const columns = useMemo<ColumnDef<PickingListItem>[]>(
    () => [
      { accessorKey: "outboundCode", header: "Outbound" },
      { accessorKey: "skuCode", header: "SKU" },
      { accessorKey: "locationCode", header: "Location" },
      { accessorKey: "qty", header: "Qty" },
      { accessorKey: "status", header: "Status", cell: (ctx) => <Badge tone={ctx.row.original.status === "PICKED" ? "good" : "warn"}>{ctx.row.original.status}</Badge> }
    ],
    []
  );

  return (
    <section>
      <PageHeader title="Picking List" subtitle="Daftar picking outbound untuk eksekusi distribusi per lokasi." />
      <ResourceState loading={isLoading} error={error} warning={warning} onRetry={reload} empty={!data.length}>
        <DataTable columns={columns} data={data} getSearchValue={(item) => `${item.outboundCode} ${item.skuCode}`} />
      </ResourceState>
    </section>
  );
}
