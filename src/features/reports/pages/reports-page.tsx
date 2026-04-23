import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { reportsRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { DataTable, Input, Label } from "../../../components/ui";
import type { ReportItem } from "../../../types/domain";
import { ResourceState } from "../../shared/components/resource-state";
import { useAsyncResource } from "../../shared/hooks/use-async-resource";

export function ReportsPage() {
  const state = useAsyncResource(() => reportsRepository.list(), [] as ReportItem[]);
  const [dateFrom, setDateFrom] = useState("2026-04-01");
  const [dateTo, setDateTo] = useState("2026-04-16");

  const columns = useMemo<ColumnDef<ReportItem>[]>(
    () => [
      { accessorKey: "reportType", header: "Report Type" },
      { accessorKey: "generatedAt", header: "Generated At" },
      { accessorKey: "summary", header: "Summary" }
    ],
    []
  );

  return (
    <section>
      <PageHeader title="Reports Hub" subtitle="Laporan mutasi, discrepancy, dan location stocks berbasis endpoint reports." />
      <div className="mb-4 grid gap-3 md:grid-cols-2">
        <div>
          <Label>Date From</Label>
          <Input type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} />
        </div>
        <div>
          <Label>Date To</Label>
          <Input type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} />
        </div>
      </div>
      <ResourceState loading={state.isLoading} error={state.error} warning={state.warning} onRetry={state.reload} empty={!state.data.length}>
        <DataTable columns={columns} data={state.data} getSearchValue={(item) => `${item.reportType} ${item.summary}`} />
      </ResourceState>
    </section>
  );
}
