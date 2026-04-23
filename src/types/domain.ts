import type { Role } from "../constants/roles";

export interface AuthMe {
  id: string;
  name: string;
  email: string;
  role: Role;
  permissions: string[];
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

export interface StockOpnameLine {
  skuCode: string;
  locationCode: string;
  systemQty: number;
  countedQty: number;
  difference: number;
  requiresApproval: boolean;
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
}

export interface AuditLogItem {
  id: string;
  module: string;
  action: string;
  actor: string;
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
  permissions: string[];
}

export interface ProductUpsertPayload {
  name: string;
  category: string;
  status: "ACTIVE" | "INACTIVE";
}

export interface ProductUpdatePayload {
  name?: string;
  category?: string;
  status?: "ACTIVE" | "INACTIVE";
}

export interface VariantSkuUpsertPayload {
  productId: string;
  variantName: string;
  size: string;
  color: string;
  skuCode: string;
  unit?: string;
}

export interface VariantSkuUpdatePayload {
  productId?: string;
  variantName?: string;
  size?: string;
  color?: string;
  skuCode?: string;
  unit?: string;
}

export interface WarehouseUpsertPayload {
  code: string;
  name: string;
}

export interface WarehouseUpdatePayload {
  code?: string;
  name?: string;
}

export interface LocationUpsertPayload {
  warehouseId: string;
  locationCode: string;
  status: "ACTIVE" | "HOLD";
  capacity: number;
}

export interface LocationUpdatePayload {
  warehouseId?: string;
  locationCode?: string;
  status?: "ACTIVE" | "HOLD";
  capacity?: number;
}

export interface UserUpsertPayload {
  name: string;
  email: string;
  password: string;
  role: Role;
  status: "ACTIVE" | "INACTIVE";
}

export interface UserUpdatePayload {
  name?: string;
  email?: string;
  password?: string;
  role?: Role;
  status?: "ACTIVE" | "INACTIVE";
}

export interface ReportQuery {
  dateFrom: string;
  dateTo: string;
  warehouseCode?: string;
}

export interface ReportItem {
  id: string;
  reportType: "INVENTORY_MOVEMENT" | "STOCK_DISCREPANCY" | "LOCATION_STOCKS";
  generatedAt: string;
  summary: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}
