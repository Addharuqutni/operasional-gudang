export type Role = "SUPER_ADMIN" | "PRODUKSI" | "GUDANG" | "DISTRIBUSI";

export type Permission =
  | "dashboard:view"
  | "stocks:view"
  | "inbound:create"
  | "outbound:create"
  | "transfer:create"
  | "stock_opname:create"
  | "stock_opname:review"
  | "discrepancy:review"
  | "approval:review"
  | "audit:view"
  | "reports:view"
  | "master:product:view"
  | "master:variant:view"
  | "master:warehouse:view"
  | "master:user:view"
  | "master:role:view"
  | "inventory_transactions:view"
  | "history:inbound:view"
  | "history:outbound:view"
  | "picking:view"
  | "sku_lookup:view"
  | "rack_assignment:view"
  | "adjustment_request:create"
  | "profile:view"
  | "profile:update";

export interface AuthMe {
  id: string;
  name: string;
  email: string;
  role: Role;
  permissions: Permission[];
  authToken?: string;
}

export interface ProductItem {
  id: string;
  name: string;
  category: string;
  status: "ACTIVE" | "INACTIVE";
}

export interface ProductVariantItem {
  id: string;
  productId: string;
  productName: string;
  variantName: string;
  size: string;
  color: string;
  skuId: string | null;
  skuCode: string;
  unit: string;
}

export interface SkuItem {
  id: string;
  code: string;
  productName: string;
  variantName: string;
  unit: string;
}

export interface WarehouseItem {
  id: string;
  code: string;
  name: string;
}

export interface LocationItem {
  id: string;
  warehouseId: string;
  warehouseCode: string;
  locationCode: string;
  status: "ACTIVE" | "HOLD";
  capacity: number;
}

export interface StockSummaryItem {
  skuId: string;
  skuCode: string;
  productName: string;
  totalQty: number;
  activeLocations: number;
  updatedAt: string;
}

export interface StockByLocationItem {
  skuId: string;
  skuCode: string;
  locationCode: string;
  warehouseCode: string;
  qty: number;
  status: "READY" | "LOW" | "CRITICAL";
}

export interface DashboardMetric {
  key: string;
  label: string;
  value: string;
  delta: string;
  tone: "neutral" | "good" | "warn";
}

export interface InventoryTransactionLine {
  id: string;
  skuId: string;
  skuCode: string;
  sourceLocationCode?: string;
  destinationLocationCode?: string;
  qty: number;
}

export interface InventoryTransactionItem {
  id: string;
  transactionCode: string;
  type: "INBOUND" | "OUTBOUND" | "TRANSFER" | "ADJUSTMENT" | "RECONCILIATION";
  status: "POSTED" | "DRAFT";
  createdBy: string;
  createdAt: string;
  lines: InventoryTransactionLine[];
}

export interface InboundPayload {
  skuId: string;
  locationId: string;
  qty: number;
  note?: string;
}

export interface OutboundLinePayload {
  skuId: string;
  sourceLocationCode: string;
  qty: number;
}

export interface OutboundPayload {
  lines: OutboundLinePayload[];
  note?: string;
}

export interface TransferPayload {
  skuId: string;
  sourceLocationCode: string;
  destinationLocationCode: string;
  qty: number;
  note?: string;
}

export interface AdjustmentRequestPayload {
  skuCode: string;
  locationCode: string;
  requestedQty: number;
  reason: string;
}

export interface StockOpnameLine {
  skuCode: string;
  locationCode: string;
  systemQty: number;
  countedQty: number;
  difference: number;
  requiresApproval: boolean;
  reconciled: boolean;
}

export interface StockOpnameSession {
  id: string;
  code: string;
  status: "DRAFT" | "SUBMITTED" | "CLOSED";
  createdBy: string;
  createdAt: string;
  lines: StockOpnameLine[];
}

export interface AdjustmentRequestItem {
  id: string;
  skuCode: string;
  locationCode: string;
  requestedQty: number;
  reason: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  submittedAt: string;
}

export interface ApprovalItem {
  id: string;
  sourceType: "STOCK_OPNAME" | "ADJUSTMENT";
  sourceCode: string;
  skuCode: string;
  locationCode: string;
  discrepancy: number;
  requestedBy: string;
  submittedAt: string;
  status: "PENDING" | "APPROVED" | "REJECTED";
  sessionId?: string;
  lineKey?: string;
  adjustmentRequestId?: string;
}

export interface AuditLogItem {
  id: string;
  module: string;
  action: string;
  actor: string;
  createdAt: string;
  ip: string;
}

export interface LoginLogItem {
  id: string;
  actor: string;
  role: Role;
  createdAt: string;
  ip: string;
}

export interface PickingListItem {
  id: string;
  outboundCode: string;
  skuCode: string;
  locationCode: string;
  qty: number;
  status: "OPEN" | "PICKED";
}

export interface UserItem {
  id: string;
  name: string;
  email: string;
  role: Role;
  status: "ACTIVE" | "INACTIVE";
}

export interface RolePermissionMatrixItem {
  role: Role;
  permissions: Permission[];
}

export interface ReportItem {
  id: string;
  reportType: "INVENTORY_MOVEMENT" | "STOCK_DISCREPANCY" | "LOCATION_STOCKS";
  generatedAt: string;
  summary: string;
}

export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: "Super Admin",
  PRODUKSI: "User Produksi",
  GUDANG: "User Gudang",
  DISTRIBUSI: "User Distribusi"
};

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  SUPER_ADMIN: [
    "dashboard:view",
    "stocks:view",
    "inbound:create",
    "outbound:create",
    "transfer:create",
    "stock_opname:create",
    "stock_opname:review",
    "discrepancy:review",
    "approval:review",
    "audit:view",
    "reports:view",
    "master:product:view",
    "master:variant:view",
    "master:warehouse:view",
    "master:user:view",
    "master:role:view",
    "inventory_transactions:view",
    "history:inbound:view",
    "history:outbound:view",
    "picking:view",
    "sku_lookup:view",
    "rack_assignment:view",
    "adjustment_request:create",
    "profile:view",
    "profile:update"
  ],
  PRODUKSI: [
    "dashboard:view",
    "inbound:create",
    "history:inbound:view",
    "sku_lookup:view",
    "stocks:view",
    "profile:view",
    "profile:update"
  ],
  GUDANG: [
    "dashboard:view",
    "stocks:view",
    "transfer:create",
    "stock_opname:create",
    "stock_opname:review",
    "discrepancy:review",
    "approval:review",
    "rack_assignment:view",
    "adjustment_request:create",
    "sku_lookup:view",
    "profile:view",
    "profile:update"
  ],
  DISTRIBUSI: [
    "dashboard:view",
    "outbound:create",
    "picking:view",
    "history:outbound:view",
    "sku_lookup:view",
    "stocks:view",
    "profile:view",
    "profile:update"
  ]
};

export const DISCREPANCY_APPROVAL_THRESHOLD = 5;
