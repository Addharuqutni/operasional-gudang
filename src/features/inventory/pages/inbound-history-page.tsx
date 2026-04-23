import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { inventoryRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { Badge, DataTable } from "../../../components/ui";
import type { InventoryTransactionItem } from "../../../types/domain";
import { ResourceState } from "../../shared/components/resource-state";
import { useAsyncResource } from "../../shared/hooks/use-async-resource";

export function InboundHistoryPage() {
  const { data, isLoading, error, warning, reload } = useAsyncResource(
    () => inventoryRepository.inboundHistory(),
    [] as InventoryTransactionItem[]
  );

  const columns = useMemo<ColumnDef<InventoryTransactionItem>[]>(
    () => [
      { accessorKey: "transactionCode", header: "Doc" },
      { accessorKey: "createdBy", header: "Created By" },
      { accessorKey: "createdAt", header: "Created At" },
      { accessorKey: "status", header: "Status", cell: (ctx) => <Badge tone="good">{ctx.row.original.status}</Badge> },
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
      <PageHeader title="Riwayat Inbound" subtitle="History transaksi inbound milik user dan operasional produksi." />
      <ResourceState loading={isLoading} error={error} warning={warning} onRetry={reload} empty={!data.length}>
        <DataTable columns={columns} data={data} getSearchValue={(item) => `${item.transactionCode} ${item.createdBy}`} />
      </ResourceState>
    </section>
  );
}
