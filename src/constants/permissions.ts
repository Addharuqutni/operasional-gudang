export const PERMISSIONS = {
  DASHBOARD_VIEW: "dashboard:view",
  STOCK_VIEW: "stocks:view",
  INBOUND_CREATE: "inbound:create",
  OUTBOUND_CREATE: "outbound:create",
  TRANSFER_CREATE: "transfer:create",
  STOCK_OPNAME_CREATE: "stock_opname:create",
  STOCK_OPNAME_REVIEW: "stock_opname:review",
  DISCREPANCY_REVIEW: "discrepancy:review",
  APPROVAL_REVIEW: "approval:review",
  AUDIT_VIEW: "audit:view",
  REPORT_VIEW: "reports:view",
  MASTER_PRODUCT_VIEW: "master:product:view",
  MASTER_VARIANT_VIEW: "master:variant:view",
  MASTER_WAREHOUSE_VIEW: "master:warehouse:view",
  MASTER_USER_VIEW: "master:user:view",
  MASTER_ROLE_VIEW: "master:role:view",
  INVENTORY_TRANSACTIONS_VIEW: "inventory_transactions:view",
  HISTORY_INBOUND_VIEW: "history:inbound:view",
  HISTORY_OUTBOUND_VIEW: "history:outbound:view",
  PICKING_LIST_VIEW: "picking:view",
  SKU_LOOKUP_VIEW: "sku_lookup:view",
  RACK_ASSIGNMENT_VIEW: "rack_assignment:view",
  ADJUSTMENT_REQUEST_CREATE: "adjustment_request:create",
  PROFILE_VIEW: "profile:view",
  PROFILE_UPDATE: "profile:update"
} as const;

export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
