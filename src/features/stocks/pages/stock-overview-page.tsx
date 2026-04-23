import { useEffect, useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { stocksRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { Badge, Button, Card, DataTable, Input } from "../../../components/ui";
import { useUiStore } from "../../../store/ui-store";
import type { StockByLocationItem, StockSummaryItem } from "../../../types/domain";
import { ResourceState } from "../../shared/components/resource-state";

export function StockOverviewPage() {
  const mode = useUiStore((state) => state.stockViewMode);
  const setMode = useUiStore((state) => state.setStockViewMode);

  const [summary, setSummary] = useState<StockSummaryItem[]>([]);
  const [byLocation, setByLocation] = useState<StockByLocationItem[]>([]);
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | undefined>();

  async function load() {
    setIsLoading(true);
    setError(null);
    try {
      const [summaryRes, locationRes] = await Promise.all([
        stocksRepository.summary(),
        stocksRepository.byLocation()
      ]);
      setSummary(summaryRes.data);
      setByLocation(locationRes.data);
      setWarning(summaryRes.warning ?? locationRes.warning);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat stock overview");
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const summaryColumns = useMemo<ColumnDef<StockSummaryItem>[]>(
    () => [
      { accessorKey: "skuCode", header: "SKU" },
      { accessorKey: "productName", header: "Produk" },
      { accessorKey: "totalQty", header: "Total Qty", cell: (ctx) => <span className="font-semibold">{ctx.row.original.totalQty} pcs</span> },
      { accessorKey: "activeLocations", header: "Lokasi Aktif", cell: (ctx) => <Badge tone="neutral">{ctx.row.original.activeLocations}</Badge> },
      { accessorKey: "updatedAt", header: "Updated" }
    ],
    []
  );

  const locationColumns = useMemo<ColumnDef<StockByLocationItem>[]>(
    () => [
      { accessorKey: "skuCode", header: "SKU" },
      { accessorKey: "locationCode", header: "Location" },
      { accessorKey: "warehouseCode", header: "Warehouse" },
      { accessorKey: "qty", header: "Qty", cell: (ctx) => <span className="font-semibold">{ctx.row.original.qty}</span> },
      {
        accessorKey: "status",
        header: "Status",
        cell: (ctx) => (
          <Badge tone={ctx.row.original.status === "READY" ? "good" : ctx.row.original.status === "LOW" ? "warn" : "danger"}>
            {ctx.row.original.status}
          </Badge>
        )
      }
    ],
    []
  );

  const filteredSummary = summary.filter(
    (item) => item.skuCode.toLowerCase().includes(query.toLowerCase()) || item.productName.toLowerCase().includes(query.toLowerCase())
  );

  const filteredLocation = byLocation.filter(
    (item) => item.skuCode.toLowerCase().includes(query.toLowerCase()) || item.locationCode.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <section>
      <PageHeader title="Stock Overview" subtitle="Dual mode by SKU dan by Location untuk visibilitas stok operasional." />

      <Card className="mb-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
          <div className="flex gap-2">
            <Button variant={mode === "BY_SKU" ? "default" : "ghost"} className="h-9" onClick={() => setMode("BY_SKU")}>
              By SKU
            </Button>
            <Button variant={mode === "BY_LOCATION" ? "secondary" : "ghost"} className="h-9" onClick={() => setMode("BY_LOCATION")}>
              By Location
            </Button>
          </div>
          <Input className="md:w-[320px]" placeholder="Cari SKU / lokasi" value={query} onChange={(event) => setQuery(event.target.value)} />
        </div>
      </Card>

      <ResourceState loading={isLoading} error={error} warning={warning} onRetry={load} empty={mode === "BY_SKU" ? !filteredSummary.length : !filteredLocation.length} emptyTitle="Stock tidak ditemukan" emptyDescription="Coba ganti kata kunci pencarian.">
        {mode === "BY_SKU" ? (
          <DataTable columns={summaryColumns} data={filteredSummary} searchPlaceholder="Filter SKU" getSearchValue={(item) => `${item.skuCode} ${item.productName}`} />
        ) : (
          <DataTable columns={locationColumns} data={filteredLocation} searchPlaceholder="Filter lokasi" getSearchValue={(item) => `${item.skuCode} ${item.locationCode}`} />
        )}
      </ResourceState>
    </section>
  );
}
