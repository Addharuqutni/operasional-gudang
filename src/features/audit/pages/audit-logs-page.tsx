import { useMemo } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { auditRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { DataTable } from "../../../components/ui";
import type { AuditLogItem } from "../../../types/domain";
import { ResourceState } from "../../shared/components/resource-state";
import { useAsyncResource } from "../../shared/hooks/use-async-resource";

export function AuditLogsPage() {
  const state = useAsyncResource(() => auditRepository.list(), [] as AuditLogItem[]);

  const columns = useMemo<ColumnDef<AuditLogItem>[]>(
    () => [
      { accessorKey: "module", header: "Module" },
      { accessorKey: "action", header: "Action" },
      { accessorKey: "actor", header: "Actor" },
      { accessorKey: "createdAt", header: "Created At" },
      { accessorKey: "ip", header: "IP" }
    ],
    []
  );

  return (
    <section>
      <PageHeader title="Audit Logs" subtitle="Jejak aksi sensitif untuk compliance operasional." />
      <ResourceState loading={state.isLoading} error={state.error} warning={state.warning} onRetry={state.reload} empty={!state.data.length}>
        <DataTable columns={columns} data={state.data} getSearchValue={(item) => `${item.module} ${item.action} ${item.actor}`} />
      </ResourceState>
    </section>
  );
}
