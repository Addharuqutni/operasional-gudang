import { useMemo, useState } from "react";
import type { ColumnDef } from "@tanstack/react-table";
import { mastersRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { Badge, Button, Card, DataTable, Input, Label, Select } from "../../../components/ui";
import { PERMISSIONS } from "../../../constants/permissions";
import { useAccess } from "../../auth/access";
import { useToast } from "../../../lib/use-toast";
import type { AdjustmentRequestItem } from "../../../types/domain";
import { ResourceState } from "../../shared/components/resource-state";
import { useAsyncResource } from "../../shared/hooks/use-async-resource";

export function AdjustmentRequestsPage() {
  const { can } = useAccess();
  const { toast } = useToast();
  const state = useAsyncResource(() => mastersRepository.adjustmentRequests(), [] as AdjustmentRequestItem[]);

  const [skuCode, setSkuCode] = useState("SKU-TSH-BLK-M");
  const [locationCode, setLocationCode] = useState("A-01-R1");
  const [requestedQty, setRequestedQty] = useState(0);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const columns = useMemo<ColumnDef<AdjustmentRequestItem>[]>(
    () => [
      { accessorKey: "skuCode", header: "SKU" },
      { accessorKey: "locationCode", header: "Location" },
      { accessorKey: "requestedQty", header: "Qty" },
      { accessorKey: "reason", header: "Reason" },
      { accessorKey: "submittedAt", header: "Submitted At" },
      { accessorKey: "status", header: "Status", cell: (ctx) => <Badge tone={ctx.row.original.status === "APPROVED" ? "good" : ctx.row.original.status === "REJECTED" ? "danger" : "warn"}>{ctx.row.original.status}</Badge> }
    ],
    []
  );

  async function handleSubmit() {
    if (!reason.trim()) {
      toast("Reason wajib diisi", "Tulis alasan adjustment request.", "warning");
      return;
    }
    if (requestedQty === 0) {
      toast("Qty tidak valid", "Requested qty tidak boleh 0.", "warning");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await mastersRepository.createAdjustmentRequest({ skuCode, locationCode, requestedQty, reason });
      toast("Request dibuat", result.warning ?? result.data.id, "success");
      setRequestedQty(0);
      setReason("");
      await state.reload();
    } catch (err) {
      toast("Gagal membuat request", err instanceof Error ? err.message : "Unknown error", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section>
      <PageHeader title="Adjustment Requests" subtitle="Pengajuan adjustment untuk discrepancy yang tidak dapat direkonsiliasi langsung." />
      <Card className="mb-4">
        <div className="grid gap-3 md:grid-cols-4">
          <div>
            <Label>SKU</Label>
            <Input value={skuCode} onChange={(event) => setSkuCode(event.target.value)} />
          </div>
          <div>
            <Label>Location</Label>
            <Input value={locationCode} onChange={(event) => setLocationCode(event.target.value)} />
          </div>
          <div>
            <Label>Requested Qty</Label>
            <Input type="number" value={requestedQty} onChange={(event) => setRequestedQty(Number(event.target.value))} />
          </div>
          <div>
            <Label>Reason</Label>
            <Input value={reason} onChange={(event) => setReason(event.target.value)} placeholder="alasan adjustment" />
          </div>
        </div>
        <Button className="mt-3" disabled={!can(PERMISSIONS.ADJUSTMENT_REQUEST_CREATE) || isSubmitting} onClick={handleSubmit}>
          {isSubmitting ? "Menyimpan..." : "Ajukan Request"}
        </Button>
      </Card>

      <ResourceState loading={state.isLoading} error={state.error} warning={state.warning} onRetry={state.reload} empty={!state.data.length}>
        <DataTable columns={columns} data={state.data} getSearchValue={(item) => `${item.skuCode} ${item.reason}`} />
      </ResourceState>
    </section>
  );
}
