import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { mastersRepository, stocksRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { Badge, Card, DataTable } from "../../../components/ui";
import type { LocationItem, StockByLocationItem } from "../../../types/domain";
import { ResourceState } from "../../shared/components/resource-state";
import { useAsyncResource } from "../../shared/hooks/use-async-resource";

export function RackAssignmentPage() {
  const locationsState = useAsyncResource(() => mastersRepository.locations(), [] as LocationItem[]);
  const stocksState = useAsyncResource(() => stocksRepository.byLocation(), [] as StockByLocationItem[]);

  const loading = locationsState.isLoading || stocksState.isLoading;
  const error = locationsState.error ?? stocksState.error;
  const warning = locationsState.warning ?? stocksState.warning;

  const columns = useMemo<ColumnDef<LocationItem>[]>(
    () => [
      { accessorKey: "warehouseCode", header: "Warehouse" },
      { accessorKey: "locationCode", header: "Location" },
      { accessorKey: "capacity", header: "Capacity" },
      {
        id: "currentSku",
        header: "Current SKU Count",
        cell: (ctx) => stocksState.data.filter((stock) => stock.locationCode === ctx.row.original.locationCode).length
      },
      { accessorKey: "status", header: "Status", cell: (ctx) => <Badge tone={ctx.row.original.status === "ACTIVE" ? "good" : "warn"}>{ctx.row.original.status}</Badge> }
    ],
    [stocksState.data]
  );

  return (
    <section>
      <PageHeader title="Rack Assignment" subtitle="Workspace pemetaan rak. Perubahan stok tetap melalui inbound final atau transfer." />
      <Card className="mb-4">
        <p className="text-sm text-muted">
          Catatan prinsip Core V1: rack assignment tidak menjadi transaksi terpisah. Gunakan halaman transfer untuk perpindahan stok aktual.
        </p>
      </Card>

      <ResourceState loading={loading} error={error} warning={warning} onRetry={() => { void locationsState.reload(); void stocksState.reload(); }} empty={!locationsState.data.length}>
        <DataTable columns={columns} data={locationsState.data} getSearchValue={(item) => `${item.warehouseCode} ${item.locationCode}`} />
      </ResourceState>
    </section>
  );
}
