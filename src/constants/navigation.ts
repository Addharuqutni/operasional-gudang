import { PERMISSIONS } from "./permissions";
import { APP_ROUTES, type AppRoute } from "./routes";
import type { Role } from "./roles";

export type NavSection = "OPERASI" | "MASTER" | "KONTROL" | "AKUN";

export interface NavItem {
  title: string;
  route: AppRoute;
  section: NavSection;
  roles: Role[];
  permission: (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
  icon: string;
}

export const NAV_ITEMS: NavItem[] = [
  { title: "Dashboard", route: APP_ROUTES.DASHBOARD, section: "OPERASI", roles: ["SUPER_ADMIN", "PRODUKSI", "GUDANG", "DISTRIBUSI"], permission: PERMISSIONS.DASHBOARD_VIEW, icon: "LayoutDashboard" },
  { title: "Stock Overview", route: APP_ROUTES.STOCK_OVERVIEW, section: "OPERASI", roles: ["SUPER_ADMIN", "PRODUKSI", "GUDANG", "DISTRIBUSI"], permission: PERMISSIONS.STOCK_VIEW, icon: "Warehouse" },
  { title: "SKU Lookup", route: APP_ROUTES.SKU_LOOKUP, section: "OPERASI", roles: ["SUPER_ADMIN", "PRODUKSI", "GUDANG", "DISTRIBUSI"], permission: PERMISSIONS.SKU_LOOKUP_VIEW, icon: "Search" },
  { title: "Inbound", route: APP_ROUTES.INBOUND, section: "OPERASI", roles: ["SUPER_ADMIN", "PRODUKSI"], permission: PERMISSIONS.INBOUND_CREATE, icon: "ArrowDownToLine" },
  { title: "Riwayat Inbound", route: APP_ROUTES.INBOUND_HISTORY, section: "OPERASI", roles: ["SUPER_ADMIN", "PRODUKSI"], permission: PERMISSIONS.HISTORY_INBOUND_VIEW, icon: "History" },
  { title: "Outbound", route: APP_ROUTES.OUTBOUND, section: "OPERASI", roles: ["SUPER_ADMIN", "DISTRIBUSI"], permission: PERMISSIONS.OUTBOUND_CREATE, icon: "ArrowUpFromLine" },
  { title: "Picking List", route: APP_ROUTES.PICKING_LIST, section: "OPERASI", roles: ["SUPER_ADMIN", "DISTRIBUSI"], permission: PERMISSIONS.PICKING_LIST_VIEW, icon: "ListChecks" },
  { title: "Riwayat Outbound", route: APP_ROUTES.OUTBOUND_HISTORY, section: "OPERASI", roles: ["SUPER_ADMIN", "DISTRIBUSI"], permission: PERMISSIONS.HISTORY_OUTBOUND_VIEW, icon: "History" },
  { title: "Transfer Stok", route: APP_ROUTES.TRANSFER, section: "OPERASI", roles: ["SUPER_ADMIN", "GUDANG"], permission: PERMISSIONS.TRANSFER_CREATE, icon: "ArrowLeftRight" },
  { title: "Rack Assignment", route: APP_ROUTES.RACK_ASSIGNMENT, section: "OPERASI", roles: ["SUPER_ADMIN", "GUDANG"], permission: PERMISSIONS.RACK_ASSIGNMENT_VIEW, icon: "MapPinned" },
  { title: "Stock Opname", route: APP_ROUTES.STOCK_OPNAME, section: "OPERASI", roles: ["SUPER_ADMIN", "GUDANG"], permission: PERMISSIONS.STOCK_OPNAME_CREATE, icon: "ClipboardList" },
  { title: "Stock Opname Review", route: APP_ROUTES.STOCK_OPNAME_REVIEW, section: "OPERASI", roles: ["SUPER_ADMIN"], permission: PERMISSIONS.STOCK_OPNAME_REVIEW, icon: "ClipboardCheck" },
  { title: "Discrepancy Review", route: APP_ROUTES.DISCREPANCY_REVIEW, section: "OPERASI", roles: ["SUPER_ADMIN", "GUDANG"], permission: PERMISSIONS.DISCREPANCY_REVIEW, icon: "TriangleAlert" },
  { title: "Adjustment Requests", route: APP_ROUTES.ADJUSTMENT_REQUESTS, section: "OPERASI", roles: ["SUPER_ADMIN", "GUDANG"], permission: PERMISSIONS.ADJUSTMENT_REQUEST_CREATE, icon: "Wrench" },
  { title: "Inventory Transactions", route: APP_ROUTES.INVENTORY_TRANSACTIONS, section: "KONTROL", roles: ["SUPER_ADMIN"], permission: PERMISSIONS.INVENTORY_TRANSACTIONS_VIEW, icon: "ScrollText" },
  { title: "Approval Queue", route: APP_ROUTES.APPROVAL_QUEUE, section: "KONTROL", roles: ["SUPER_ADMIN", "GUDANG"], permission: PERMISSIONS.APPROVAL_REVIEW, icon: "ShieldCheck" },
  { title: "Audit Logs", route: APP_ROUTES.AUDIT_LOGS, section: "KONTROL", roles: ["SUPER_ADMIN"], permission: PERMISSIONS.AUDIT_VIEW, icon: "FileClock" },
  { title: "Reports", route: APP_ROUTES.REPORTS, section: "KONTROL", roles: ["SUPER_ADMIN"], permission: PERMISSIONS.REPORT_VIEW, icon: "LineChart" },
  { title: "Product Master", route: APP_ROUTES.MASTER_PRODUCTS, section: "MASTER", roles: ["SUPER_ADMIN"], permission: PERMISSIONS.MASTER_PRODUCT_VIEW, icon: "Boxes" },
  { title: "Variant & SKU", route: APP_ROUTES.MASTER_VARIANTS, section: "MASTER", roles: ["SUPER_ADMIN"], permission: PERMISSIONS.MASTER_VARIANT_VIEW, icon: "Shapes" },
  { title: "Warehouse & Location", route: APP_ROUTES.MASTER_WAREHOUSE_LOCATIONS, section: "MASTER", roles: ["SUPER_ADMIN"], permission: PERMISSIONS.MASTER_WAREHOUSE_VIEW, icon: "Building" },
  { title: "User Management", route: APP_ROUTES.MASTER_USERS, section: "MASTER", roles: ["SUPER_ADMIN"], permission: PERMISSIONS.MASTER_USER_VIEW, icon: "Users" },
  { title: "Role & Permission", route: APP_ROUTES.MASTER_ROLES_PERMISSIONS, section: "MASTER", roles: ["SUPER_ADMIN"], permission: PERMISSIONS.MASTER_ROLE_VIEW, icon: "KeyRound" },
  { title: "Profile Account", route: APP_ROUTES.PROFILE, section: "AKUN", roles: ["SUPER_ADMIN", "PRODUKSI", "GUDANG", "DISTRIBUSI"], permission: PERMISSIONS.PROFILE_VIEW, icon: "UserRound" }
];
