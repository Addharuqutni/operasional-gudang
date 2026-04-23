import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { approvalsRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { Badge, Button, DataTable } from "../../../components/ui";
import { PERMISSIONS } from "../../../constants/permissions";
import { useToast } from "../../../lib/use-toast";
import type { ApprovalItem } from "../../../types/domain";
import { useAccess } from "../../auth/access";
import { ResourceState } from "../../shared/components/resource-state";
import { useAsyncResource } from "../../shared/hooks/use-async-resource";

export function ApprovalQueuePage() {
  const { can, role } = useAccess();
  const { toast } = useToast();
  const state = useAsyncResource(() => approvalsRepository.list(), [] as ApprovalItem[]);
  const [busyId, setBusyId] = useState("");

  async function handleAction(id: string, mode: "approve" | "reject") {
    setBusyId(id);
    try {
      const result = mode === "approve" ? await approvalsRepository.approve(id) : await approvalsRepository.reject(id);
      toast(mode === "approve" ? "Approval disetujui" : "Approval ditolak", result.warning, "success");
      await state.reload();
    } catch (err) {
      toast("Action gagal", err instanceof Error ? err.message : "Unknown error", "error");
    } finally {
      setBusyId("");
    }
  }

  const columns = useMemo<ColumnDef<ApprovalItem>[]>(
    () => [
      { accessorKey: "sourceCode", header: "Source" },
      { accessorKey: "skuCode", header: "SKU" },
      { accessorKey: "locationCode", header: "Location" },
      { accessorKey: "discrepancy", header: "Discrepancy" },
      { accessorKey: "requestedBy", header: "Requested By" },
      { accessorKey: "submittedAt", header: "Submitted At" },
      {
        accessorKey: "status",
        header: "Status",
        cell: (ctx) => (
          <Badge tone={ctx.row.original.status === "APPROVED" ? "good" : ctx.row.original.status === "REJECTED" ? "danger" : "warn"}>
            {ctx.row.original.status}
          </Badge>
        )
      },
      {
        id: "action",
        header: "Action",
        cell: (ctx) => (
          <div className="flex gap-2">
            <Button
              variant="secondary"
              className="h-8 px-2 text-xs"
              disabled={!can(PERMISSIONS.APPROVAL_REVIEW) || role !== "SUPER_ADMIN" || ctx.row.original.status !== "PENDING" || busyId === ctx.row.original.id}
              onClick={() => {
                void handleAction(ctx.row.original.id, "approve");
              }}
            >
              Approve
            </Button>
            <Button
              variant="destructive"
              className="h-8 px-2 text-xs"
              disabled={!can(PERMISSIONS.APPROVAL_REVIEW) || role !== "SUPER_ADMIN" || ctx.row.original.status !== "PENDING" || busyId === ctx.row.original.id}
              onClick={() => {
                void handleAction(ctx.row.original.id, "reject");
              }}
            >
              Reject
            </Button>
          </div>
        )
      }
    ],
    [busyId, can, role]
  );

  return (
    <section>
      <PageHeader title="Approval Queue" subtitle="Antrian approval discrepancy besar dan adjustment request." />
      <ResourceState loading={state.isLoading} error={state.error} warning={state.warning} onRetry={state.reload} empty={!state.data.length}>
        <DataTable columns={columns} data={state.data} getSearchValue={(item) => `${item.sourceCode} ${item.skuCode} ${item.requestedBy}`} />
      </ResourceState>
    </section>
  );
}
