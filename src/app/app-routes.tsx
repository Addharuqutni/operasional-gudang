import { Navigate, Route, Routes } from "react-router-dom";
import { APP_ROUTES } from "../constants/routes";
import { PERMISSIONS } from "../constants/permissions";
import { RequireAuth, RequirePermission, RequireRole } from "../features/auth/guards";
import { LoginPage } from "../features/auth/pages/login-page";
import { DashboardPage } from "../features/dashboard/pages/dashboard-page";
import { StockOverviewPage } from "../features/stocks/pages/stock-overview-page";
import { SkuLookupPage } from "../features/stocks/pages/sku-lookup-page";
import { InboundPage } from "../features/inventory/pages/inbound-page";
import { OutboundPage } from "../features/inventory/pages/outbound-page";
import { TransferPage } from "../features/inventory/pages/transfer-page";
import { InboundHistoryPage } from "../features/inventory/pages/inbound-history-page";
import { OutboundHistoryPage } from "../features/inventory/pages/outbound-history-page";
import { PickingListPage } from "../features/inventory/pages/picking-list-page";
import { InventoryTransactionsPage } from "../features/inventory/pages/inventory-transactions-page";
import { RackAssignmentPage } from "../features/inventory/pages/rack-assignment-page";
import { AdjustmentRequestsPage } from "../features/inventory/pages/adjustment-requests-page";
import { StockOpnamePage } from "../features/opname/pages/stock-opname-page";
import { StockOpnameReviewPage } from "../features/opname/pages/stock-opname-review-page";
import { DiscrepancyReviewPage } from "../features/opname/pages/discrepancy-review-page";
import { ApprovalQueuePage } from "../features/approvals/pages/approval-queue-page";
import { AuditLogsPage } from "../features/audit/pages/audit-logs-page";
import { ProductMasterPage } from "../features/masters/pages/product-master-page";
import { VariantSkuMasterPage } from "../features/masters/pages/variant-sku-master-page";
import { WarehouseLocationsPage } from "../features/masters/pages/warehouse-locations-page";
import { UserManagementPage } from "../features/masters/pages/user-management-page";
import { RolePermissionsPage } from "../features/masters/pages/role-permissions-page";
import { ReportsPage } from "../features/reports/pages/reports-page";
import { ProfilePage } from "../features/shared/pages/profile-page";
import { NotFoundPage } from "../features/shared/pages/not-found-page";
import { AppShell } from "./layout/app-shell";

function withPermission(permission: (typeof PERMISSIONS)[keyof typeof PERMISSIONS], element: JSX.Element) {
  return <RequirePermission permission={permission}>{element}</RequirePermission>;
}

function withSuperAdmin(element: JSX.Element) {
  return <RequireRole role="SUPER_ADMIN">{element}</RequireRole>;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path={APP_ROUTES.LOGIN} element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route index element={<Navigate to={APP_ROUTES.DASHBOARD} replace />} />
          <Route path={APP_ROUTES.DASHBOARD} element={withPermission(PERMISSIONS.DASHBOARD_VIEW, <DashboardPage />)} />
          <Route path={APP_ROUTES.PROFILE} element={withPermission(PERMISSIONS.PROFILE_VIEW, <ProfilePage />)} />

          <Route path={APP_ROUTES.STOCK_OVERVIEW} element={withPermission(PERMISSIONS.STOCK_VIEW, <StockOverviewPage />)} />
          <Route path={APP_ROUTES.SKU_LOOKUP} element={withPermission(PERMISSIONS.SKU_LOOKUP_VIEW, <SkuLookupPage />)} />

          <Route path={APP_ROUTES.INBOUND} element={withPermission(PERMISSIONS.INBOUND_CREATE, <InboundPage />)} />
          <Route path={APP_ROUTES.INBOUND_HISTORY} element={withPermission(PERMISSIONS.HISTORY_INBOUND_VIEW, <InboundHistoryPage />)} />
          <Route path={APP_ROUTES.OUTBOUND} element={withPermission(PERMISSIONS.OUTBOUND_CREATE, <OutboundPage />)} />
          <Route path={APP_ROUTES.OUTBOUND_HISTORY} element={withPermission(PERMISSIONS.HISTORY_OUTBOUND_VIEW, <OutboundHistoryPage />)} />
          <Route path={APP_ROUTES.PICKING_LIST} element={withPermission(PERMISSIONS.PICKING_LIST_VIEW, <PickingListPage />)} />
          <Route path={APP_ROUTES.TRANSFER} element={withPermission(PERMISSIONS.TRANSFER_CREATE, <TransferPage />)} />
          <Route path={APP_ROUTES.RACK_ASSIGNMENT} element={withPermission(PERMISSIONS.RACK_ASSIGNMENT_VIEW, <RackAssignmentPage />)} />
          <Route path={APP_ROUTES.ADJUSTMENT_REQUESTS} element={withPermission(PERMISSIONS.ADJUSTMENT_REQUEST_CREATE, <AdjustmentRequestsPage />)} />
          <Route path={APP_ROUTES.INVENTORY_TRANSACTIONS} element={withPermission(PERMISSIONS.INVENTORY_TRANSACTIONS_VIEW, <InventoryTransactionsPage />)} />

          <Route path={APP_ROUTES.STOCK_OPNAME} element={withPermission(PERMISSIONS.STOCK_OPNAME_CREATE, <StockOpnamePage />)} />
          <Route path={APP_ROUTES.STOCK_OPNAME_REVIEW} element={withPermission(PERMISSIONS.STOCK_OPNAME_REVIEW, <StockOpnameReviewPage />)} />
          <Route path={APP_ROUTES.DISCREPANCY_REVIEW} element={withPermission(PERMISSIONS.DISCREPANCY_REVIEW, <DiscrepancyReviewPage />)} />

          <Route path={APP_ROUTES.APPROVAL_QUEUE} element={withPermission(PERMISSIONS.APPROVAL_REVIEW, <ApprovalQueuePage />)} />
          <Route path={APP_ROUTES.AUDIT_LOGS} element={withPermission(PERMISSIONS.AUDIT_VIEW, <AuditLogsPage />)} />
          <Route path={APP_ROUTES.REPORTS} element={withPermission(PERMISSIONS.REPORT_VIEW, <ReportsPage />)} />

          <Route path={APP_ROUTES.MASTER_PRODUCTS} element={withSuperAdmin(withPermission(PERMISSIONS.MASTER_PRODUCT_VIEW, <ProductMasterPage />))} />
          <Route path={APP_ROUTES.MASTER_VARIANTS} element={withSuperAdmin(withPermission(PERMISSIONS.MASTER_VARIANT_VIEW, <VariantSkuMasterPage />))} />
          <Route path={APP_ROUTES.MASTER_WAREHOUSE_LOCATIONS} element={withSuperAdmin(withPermission(PERMISSIONS.MASTER_WAREHOUSE_VIEW, <WarehouseLocationsPage />))} />
          <Route path={APP_ROUTES.MASTER_USERS} element={withSuperAdmin(withPermission(PERMISSIONS.MASTER_USER_VIEW, <UserManagementPage />))} />
          <Route path={APP_ROUTES.MASTER_ROLES_PERMISSIONS} element={withSuperAdmin(withPermission(PERMISSIONS.MASTER_ROLE_VIEW, <RolePermissionsPage />))} />
        </Route>
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
