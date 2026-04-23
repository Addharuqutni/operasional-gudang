import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { approvalsRepository, dashboardRepository, stocksRepository } from "../../../api/repositories";
import { PageHeader } from "../../../components/shared/page-header";
import { PERMISSIONS } from "../../../constants/permissions";
import { APP_ROUTES } from "../../../constants/routes";
import type { ApprovalItem, DashboardMetric, StockSummaryItem } from "../../../types/domain";
import { Badge, Card } from "../../../components/ui";
import { useAuthStore } from "../../../store/auth-store";

export function DashboardPage() {
  const currentUser = useAuthStore((state) => state.currentUser);
  const role = currentUser?.role ?? "SUPER_ADMIN";
  const permissions = currentUser?.permissions ?? [];
  const canApprovalQueue = permissions.includes(PERMISSIONS.APPROVAL_REVIEW);
  const canInbound = permissions.includes(PERMISSIONS.INBOUND_CREATE);
  const canOutbound = permissions.includes(PERMISSIONS.OUTBOUND_CREATE);

  const [metrics, setMetrics] = useState<DashboardMetric[]>([]);
  const [criticalStocks, setCriticalStocks] = useState<StockSummaryItem[]>([]);
  const [pendingApprovals, setPendingApprovals] = useState<ApprovalItem[]>([]);
  const [panelWarnings, setPanelWarnings] = useState<string[]>([]);

  useEffect(() => {
    let mounted = true;

    async function load() {
      const results = await Promise.allSettled([
        dashboardRepository.summary(role),
        stocksRepository.summary(),
        canApprovalQueue
          ? approvalsRepository.list()
          : Promise.resolve({ data: [] as ApprovalItem[], fromFallback: false, warning: undefined })
      ]);

      if (!mounted) {
        return;
      }

      const warnings: string[] = [];

      const dashboardResult = results[0];
      if (dashboardResult.status === "fulfilled") {
        setMetrics(dashboardResult.value.data);
        if (dashboardResult.value.warning) warnings.push(dashboardResult.value.warning);
      } else {
        warnings.push("Panel ringkasan gagal dimuat.");
      }

      const stockResult = results[1];
      if (stockResult.status === "fulfilled") {
        setCriticalStocks(stockResult.value.data.filter((item) => item.totalQty < 100));
        if (stockResult.value.warning) warnings.push(stockResult.value.warning);
      } else {
        warnings.push("Panel stok kritis gagal dimuat.");
      }

      const approvalResult = results[2];
      if (!canApprovalQueue) {
        setPendingApprovals([]);
      } else if (approvalResult.status === "fulfilled") {
        setPendingApprovals(approvalResult.value.data.filter((item) => item.status === "PENDING"));
        if (approvalResult.value.warning) warnings.push(approvalResult.value.warning);
      } else {
        warnings.push("Panel approval gagal dimuat.");
      }

      setPanelWarnings(warnings);
    }

    void load();

    return () => {
      mounted = false;
    };
  }, [canApprovalQueue, role]);

  const quickLinks = [
    { label: "Cek stok", to: APP_ROUTES.STOCK_OVERVIEW, visible: true },
    { label: "Input inbound", to: APP_ROUTES.INBOUND, visible: canInbound },
    { label: "Buat outbound", to: APP_ROUTES.OUTBOUND, visible: canOutbound },
    { label: `Queue approval (${pendingApprovals.length})`, to: APP_ROUTES.APPROVAL_QUEUE, visible: canApprovalQueue }
  ].filter((item) => item.visible);

  return (
    <section>
      <PageHeader
        title="Operational Dashboard"
        subtitle="Panel ringkasan role-based dengan ketahanan panel-level bila sebagian endpoint gagal."
      />

      {panelWarnings.length ? (
        <div className="mb-3 flex flex-wrap gap-2">
          {panelWarnings.map((warning) => (
            <Badge key={warning} tone="warn">
              {warning}
            </Badge>
          ))}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {metrics.map((metric) => (
          <Card key={metric.key}>
            <p className="text-xs uppercase tracking-[0.12em] text-muted">{metric.label}</p>
            <p className="mt-2 font-display text-3xl tracking-[0.04em]">{metric.value}</p>
            <Badge className="mt-3" tone={metric.tone === "good" ? "good" : metric.tone === "warn" ? "warn" : "neutral"}>
              {metric.delta}
            </Badge>
          </Card>
        ))}
      </div>

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.1fr_1fr]">
        <Card>
          <h2 className="font-display text-xl uppercase tracking-[0.08em]">Stok Kritis</h2>
          <div className="mt-3 space-y-2 text-sm">
            {criticalStocks.length ? (
              criticalStocks.map((item) => (
                <div key={item.skuId} className="rounded-md border border-warning/35 bg-warning/10 p-3 text-[#ffe5a7]">
                  {item.skuCode} tersisa {item.totalQty} pcs ({item.activeLocations} lokasi aktif)
                </div>
              ))
            ) : (
              <p className="text-muted">Tidak ada SKU kritis.</p>
            )}
          </div>
        </Card>

        <Card>
          <h2 className="font-display text-xl uppercase tracking-[0.08em]">Aksi Cepat</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {quickLinks.map((link) => (
              <Link key={link.to} className="quick-link" to={link.to}>
                {link.label}
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </section>
  );
}
