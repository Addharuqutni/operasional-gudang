import { useMemo, useState } from "react";
import { stockOpnameRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { Badge, Button, Card, Input } from "../../../components/ui";
import { useToast } from "../../../lib/use-toast";
import { evaluateOpnameDifference } from "../utils";
import { ResourceState } from "../../shared/components/resource-state";
import { useAsyncResource } from "../../shared/hooks/use-async-resource";

export function StockOpnamePage() {
  const { toast } = useToast();
  const state = useAsyncResource(() => stockOpnameRepository.sessions(), []);
  const session = state.data[0];
  const [isSubmitting, setIsSubmitting] = useState(false);

  const lines = session?.lines ?? [];
  const summary = useMemo(() => {
    const discrepancyCount = lines.filter((line) => line.countedQty - line.systemQty !== 0).length;
    const requiresApprovalCount = lines.filter((line) => Math.abs(line.countedQty - line.systemQty) > 5).length;
    return { discrepancyCount, requiresApprovalCount };
  }, [lines]);

  async function handleSubmitSession() {
    if (!session) {
      return;
    }
    setIsSubmitting(true);
    try {
      const result = await stockOpnameRepository.submit(session.id);
      toast("Session disubmit", result.warning ?? result.data.status, "success");
      await state.reload();
    } catch (error) {
      toast("Submit gagal", error instanceof Error ? error.message : "Unknown error", "error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section>
      <PageHeader title="Stock Opname Workspace" subtitle="Input hitung fisik, hitung selisih, dan tandai kebutuhan approval." />
      <ResourceState loading={state.isLoading} error={state.error} warning={state.warning} onRetry={state.reload} empty={!session}>
        <Card className="mb-4">
          <div className="flex flex-wrap gap-2">
            <Badge tone="neutral">Sesi: {session?.code}</Badge>
            <Badge tone={summary.discrepancyCount ? "warn" : "good"}>{summary.discrepancyCount} discrepancy</Badge>
            <Badge tone={summary.requiresApprovalCount ? "danger" : "good"}>{summary.requiresApprovalCount} wajib approval</Badge>
          </div>
        </Card>

        <Card className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-b border-border bg-black/10">
                <tr className="text-left text-xs uppercase tracking-[0.14em] text-muted">
                  <th className="px-4 py-3">SKU</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">System Qty</th>
                  <th className="px-4 py-3">Counted Qty</th>
                  <th className="px-4 py-3">Diff</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line) => {
                  const result = evaluateOpnameDifference(line.systemQty, line.countedQty);
                  return (
                    <tr key={`${line.skuCode}-${line.locationCode}`} className="border-b border-border/60">
                      <td className="px-4 py-3">{line.skuCode}</td>
                      <td className="px-4 py-3">{line.locationCode}</td>
                      <td className="px-4 py-3">{line.systemQty}</td>
                      <td className="px-4 py-3">
                        <Input className="h-9 max-w-[120px]" type="number" value={line.countedQty} readOnly />
                      </td>
                      <td className="px-4 py-3">{result.difference > 0 ? `+${result.difference}` : result.difference}</td>
                      <td className="px-4 py-3">
                        <Badge tone={result.requiresApproval ? "danger" : result.difference === 0 ? "neutral" : "warn"}>
                          {result.requiresApproval ? "Requires Approval" : result.difference === 0 ? "Balanced" : "Can Reconcile"}
                        </Badge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <Button className="mt-4" disabled={isSubmitting} onClick={handleSubmitSession}>
          {isSubmitting ? "Memproses..." : "Submit Session"}
        </Button>
      </ResourceState>
    </section>
  );
}
