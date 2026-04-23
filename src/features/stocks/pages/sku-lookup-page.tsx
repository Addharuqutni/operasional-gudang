import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { useAsyncResource } from "../../shared/hooks/use-async-resource";
import { stocksRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { Card, DataTable, Input } from "../../../components/ui";
import type { StockByLocationItem } from "../../../types/domain";
import { ResourceState } from "../../shared/components/resource-state";

export function SkuLookupPage() {
  const { data, isLoading, error, warning, reload } = useAsyncResource(
    () => stocksRepository.byLocation(),
    [] as StockByLocationItem[]
  );
  const [skuQuery, setSkuQuery] = useState("");

  const filtered = useMemo(
    () => data.filter((item) => item.skuCode.toLowerCase().includes(skuQuery.toLowerCase())),
    [data, skuQuery]
  );

  const columns = useMemo<ColumnDef<StockByLocationItem>[]>(
    () => [
      { accessorKey: "skuCode", header: "SKU" },
      { accessorKey: "locationCode", header: "Location" },
      { accessorKey: "warehouseCode", header: "Warehouse" },
      { accessorKey: "qty", header: "Qty" },
      { accessorKey: "status", header: "Status" }
    ],
    []
  );

  return (
    <section>
      <PageHeader title="SKU Lookup" subtitle="Pencarian cepat distribusi stok SKU per location untuk user operasional." />
      <Card className="mb-4 max-w-lg">
        <Input placeholder="Cari kode SKU" value={skuQuery} onChange={(event) => setSkuQuery(event.target.value)} />
      </Card>

      <ResourceState loading={isLoading} error={error} warning={warning} onRetry={reload} empty={!filtered.length}>
        <DataTable columns={columns} data={filtered} searchPlaceholder="Cari SKU" getSearchValue={(item) => `${item.skuCode} ${item.locationCode}`} />
      </ResourceState>
    </section>
  );
}
