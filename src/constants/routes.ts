export const APP_ROUTES = {
  LOGIN: "/login",
  DASHBOARD: "/dashboard",
  PROFILE: "/profile",
  STOCK_OVERVIEW: "/stock-overview",
  SKU_LOOKUP: "/sku-lookup",
  INBOUND: "/inbound",
  INBOUND_HISTORY: "/inbound-history",
  OUTBOUND: "/outbound",
  OUTBOUND_HISTORY: "/outbound-history",
  PICKING_LIST: "/picking-list",
  TRANSFER: "/transfer",
  RACK_ASSIGNMENT: "/rack-assignment",
  ADJUSTMENT_REQUESTS: "/adjustment-requests",
  STOCK_OPNAME: "/stock-opname",
  STOCK_OPNAME_REVIEW: "/stock-opname-review",
  DISCREPANCY_REVIEW: "/discrepancy-review",
  APPROVAL_QUEUE: "/approvals",
  AUDIT_LOGS: "/audit-logs",
  INVENTORY_TRANSACTIONS: "/inventory-transactions",
  MASTER_PRODUCTS: "/master-products",
  MASTER_VARIANTS: "/master-variants",
  MASTER_WAREHOUSE_LOCATIONS: "/master-warehouses-locations",
  MASTER_USERS: "/master-users",
  MASTER_ROLES_PERMISSIONS: "/master-roles-permissions",
  REPORTS: "/reports"
} as const;

export type AppRoute = (typeof APP_ROUTES)[keyof typeof APP_ROUTES];
