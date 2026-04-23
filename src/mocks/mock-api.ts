import { ROLE_PERMISSIONS } from "../constants/permission-matrix";
import { PERMISSIONS } from "../constants/permissions";
import { ROLES, type Role } from "../constants/roles";
import { sleep } from "../lib/utils";
import {
  MOCK_ADJUSTMENT_REQUESTS,
  MOCK_APPROVALS,
  MOCK_AUDIT_LOGS,
  MOCK_DASHBOARD,
  MOCK_INVENTORY_TRANSACTIONS,
  MOCK_LOCATIONS,
  MOCK_PICKING_LIST,
  MOCK_PRODUCTS,
  MOCK_REPORTS,
  MOCK_SKUS,
  MOCK_STOCK_BY_LOCATION,
  MOCK_STOCK_OPNAME_SESSIONS,
  MOCK_STOCK_SUMMARY,
  MOCK_USERS,
  MOCK_VARIANTS,
  MOCK_WAREHOUSES
} from "./db";
import type {
  AdjustmentRequestItem,
  ApprovalItem,
  AuditLogItem,
  AuthMe,
  DashboardMetric,
  InboundPayload,
  InventoryTransactionItem,
  LocationItem,
  LocationUpdatePayload,
  LocationUpsertPayload,
  LoginPayload,
  OutboundPayload,
  PickingListItem,
  ProductItem,
  ProductUpdatePayload,
  ProductUpsertPayload,
  ProductVariantItem,
  ReportItem,
  RolePermissionMatrixItem,
  SkuItem,
  StockByLocationItem,
  StockOpnameSession,
  StockSummaryItem,
  TransferPayload,
  UserItem,
  UserUpdatePayload,
  UserUpsertPayload,
  VariantSkuUpdatePayload,
  VariantSkuUpsertPayload,
  WarehouseItem,
  WarehouseUpdatePayload,
  WarehouseUpsertPayload
} from "../types/domain";

let approvals = [...MOCK_APPROVALS];
let transactions = [...MOCK_INVENTORY_TRANSACTIONS];
let stockOpnameSessions = [...MOCK_STOCK_OPNAME_SESSIONS];
let adjustmentRequests = [...MOCK_ADJUSTMENT_REQUESTS];
let products = [...MOCK_PRODUCTS];
let variants = [...MOCK_VARIANTS];
let skus = [...MOCK_SKUS];
let warehouses = [...MOCK_WAREHOUSES];
let locations = [...MOCK_LOCATIONS];
let users = [...MOCK_USERS];
let rolePermissions: RolePermissionMatrixItem[] = ROLES.map((role) => ({
  role,
  permissions: [...ROLE_PERMISSIONS[role]]
}));

function code(prefix: string) {
  return `${prefix}-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
}

function id(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function mockToken(role: Role) {
  return `mock-token-${role.toLowerCase()}-${Date.now()}`;
}

function findProduct(productId: string): ProductItem {
  const product = products.find((item) => item.id === productId);
  if (!product) {
    throw new Error("Product tidak ditemukan.");
  }
  return product;
}

function findVariant(variantId: string): ProductVariantItem {
  const item = variants.find((variant) => variant.id === variantId);
  if (!item) {
    throw new Error("Variant tidak ditemukan.");
  }
  return item;
}

function findWarehouse(warehouseId: string): WarehouseItem {
  const item = warehouses.find((warehouse) => warehouse.id === warehouseId);
  if (!item) {
    throw new Error("Warehouse tidak ditemukan.");
  }
  return item;
}

function findUser(userId: string): UserItem {
  const item = users.find((user) => user.id === userId);
  if (!item) {
    throw new Error("User tidak ditemukan.");
  }
  return item;
}

function normalizeVariantName(variantName: string, size: string) {
  return `${variantName} / ${size}`;
}

export const mockApi = {
  async login(payload: LoginPayload): Promise<AuthMe> {
    await sleep(120);
    const email = payload.email.trim().toLowerCase();
    const role: Role = email.includes("produksi")
      ? "PRODUKSI"
      : email.includes("gudang")
      ? "GUDANG"
      : email.includes("distribusi")
      ? "DISTRIBUSI"
      : "SUPER_ADMIN";

    return {
      id: `mock-${role.toLowerCase()}`,
      name: "User Internal",
      email: email || `${role.toLowerCase()}@internal.gudang.local`,
      role,
      permissions: ROLE_PERMISSIONS[role],
      authToken: mockToken(role)
    };
  },

  async me(role: Role = "SUPER_ADMIN"): Promise<AuthMe> {
    await sleep(80);
    return {
      id: `mock-${role.toLowerCase()}`,
      name: "Internal User",
      email: `${role.toLowerCase()}@internal.gudang.local`,
      role,
      permissions: ROLE_PERMISSIONS[role],
      authToken: mockToken(role)
    };
  },

  async dashboard(role: Role): Promise<DashboardMetric[]> {
    await sleep(80);
    return MOCK_DASHBOARD[role];
  },

  async stockSummary(): Promise<StockSummaryItem[]> {
    await sleep(80);
    return MOCK_STOCK_SUMMARY;
  },

  async stockByLocation(): Promise<StockByLocationItem[]> {
    await sleep(80);
    return MOCK_STOCK_BY_LOCATION;
  },

  async stockBySku(skuId: string): Promise<StockByLocationItem[]> {
    await sleep(80);
    return MOCK_STOCK_BY_LOCATION.filter((row) => row.skuId === skuId);
  },

  async createInbound(payload: InboundPayload): Promise<{ transactionCode: string }> {
    await sleep(120);
    transactions = [
      {
        id: `trx-${Date.now()}`,
        transactionCode: code("IN"),
        type: "INBOUND",
        status: "POSTED",
        createdBy: "Mock User",
        createdAt: new Date().toISOString(),
        lines: [
          {
            id: `line-${Date.now()}`,
            skuId: payload.skuId,
            skuCode: skus.find((sku) => sku.id === payload.skuId)?.code ?? "UNKNOWN",
            destinationLocationCode: locations.find((loc) => loc.id === payload.locationId)?.locationCode,
            qty: payload.qty
          }
        ]
      },
      ...transactions
    ];
    return { transactionCode: transactions[0].transactionCode };
  },

  async createOutbound(payload: OutboundPayload): Promise<{ transactionCode: string }> {
    await sleep(120);
    const transactionCode = code("OUT");
    transactions = [
      {
        id: `trx-${Date.now()}`,
        transactionCode,
        type: "OUTBOUND",
        status: "POSTED",
        createdBy: "Mock User",
        createdAt: new Date().toISOString(),
        lines: payload.lines.map((line, idx) => ({
          id: `line-${Date.now()}-${idx}`,
          skuId: line.skuId,
          skuCode: skus.find((sku) => sku.id === line.skuId)?.code ?? "UNKNOWN",
          sourceLocationCode: line.sourceLocationCode,
          qty: line.qty
        }))
      },
      ...transactions
    ];

    return { transactionCode };
  },

  async createTransfer(payload: TransferPayload): Promise<{ transactionCode: string }> {
    await sleep(120);
    const transactionCode = code("TRF");
    transactions = [
      {
        id: `trx-${Date.now()}`,
        transactionCode,
        type: "TRANSFER",
        status: "POSTED",
        createdBy: "Mock User",
        createdAt: new Date().toISOString(),
        lines: [
          {
            id: `line-${Date.now()}`,
            skuId: payload.skuId,
            skuCode: skus.find((sku) => sku.id === payload.skuId)?.code ?? "UNKNOWN",
            sourceLocationCode: payload.sourceLocationCode,
            destinationLocationCode: payload.destinationLocationCode,
            qty: payload.qty
          }
        ]
      },
      ...transactions
    ];

    return { transactionCode };
  },

  async inventoryTransactions(): Promise<InventoryTransactionItem[]> {
    await sleep(80);
    return transactions;
  },

  async inboundHistory(): Promise<InventoryTransactionItem[]> {
    await sleep(80);
    return transactions.filter((tx) => tx.type === "INBOUND");
  },

  async outboundHistory(): Promise<InventoryTransactionItem[]> {
    await sleep(80);
    return transactions.filter((tx) => tx.type === "OUTBOUND");
  },

  async pickingList(): Promise<PickingListItem[]> {
    await sleep(80);
    return MOCK_PICKING_LIST;
  },

  async stockOpnameSessions(): Promise<StockOpnameSession[]> {
    await sleep(80);
    return stockOpnameSessions;
  },

  async submitStockOpname(sessionId: string): Promise<{ status: string }> {
    await sleep(120);
    stockOpnameSessions = stockOpnameSessions.map((session) =>
      session.id === sessionId ? { ...session, status: "SUBMITTED" } : session
    );
    return { status: "SUBMITTED" };
  },

  async approvals(): Promise<ApprovalItem[]> {
    await sleep(80);
    return approvals;
  },

  async approve(approvalId: string): Promise<{ status: string }> {
    await sleep(120);
    approvals = approvals.map((item) => (item.id === approvalId ? { ...item, status: "APPROVED" } : item));
    return { status: "APPROVED" };
  },

  async reject(approvalId: string): Promise<{ status: string }> {
    await sleep(120);
    approvals = approvals.map((item) => (item.id === approvalId ? { ...item, status: "REJECTED" } : item));
    return { status: "REJECTED" };
  },

  async auditLogs(): Promise<AuditLogItem[]> {
    await sleep(80);
    return MOCK_AUDIT_LOGS;
  },

  async reports(): Promise<ReportItem[]> {
    await sleep(80);
    return MOCK_REPORTS;
  },

  async products(): Promise<ProductItem[]> {
    await sleep(80);
    return products;
  },

  async createProduct(payload: ProductUpsertPayload): Promise<ProductItem> {
    await sleep(120);
    if (products.some((item) => item.name.toLowerCase() === payload.name.trim().toLowerCase())) {
      throw new Error("Nama product sudah digunakan.");
    }
    const created: ProductItem = {
      id: id("prd"),
      name: payload.name.trim(),
      category: payload.category.trim(),
      status: payload.status
    };
    products = [created, ...products];
    return created;
  },

  async updateProduct(productId: string, payload: ProductUpdatePayload): Promise<ProductItem> {
    await sleep(120);
    const existing = findProduct(productId);
    const nextName = payload.name?.trim() ?? existing.name;
    if (nextName.toLowerCase() !== existing.name.toLowerCase() && products.some((item) => item.id !== productId && item.name.toLowerCase() === nextName.toLowerCase())) {
      throw new Error("Nama product sudah digunakan.");
    }

    const updated: ProductItem = {
      ...existing,
      name: nextName,
      category: payload.category?.trim() ?? existing.category,
      status: payload.status ?? existing.status
    };
    products = products.map((item) => (item.id === productId ? updated : item));
    variants = variants.map((item) =>
      item.productId === productId
        ? {
            ...item,
            productName: updated.name
          }
        : item
    );
    skus = skus.map((item) =>
      variants.some((variant) => variant.productId === productId && variant.skuId === item.id)
        ? { ...item, productName: updated.name }
        : item
    );
    return updated;
  },

  async deleteProduct(productId: string): Promise<{ ok: true }> {
    await sleep(120);
    if (variants.some((item) => item.productId === productId)) {
      throw new Error("Product masih memiliki variant.");
    }
    products = products.filter((item) => item.id !== productId);
    return { ok: true };
  },

  async variants(): Promise<ProductVariantItem[]> {
    await sleep(80);
    return variants;
  },

  async createVariant(payload: VariantSkuUpsertPayload): Promise<ProductVariantItem> {
    await sleep(120);
    const product = findProduct(payload.productId);
    if (skus.some((item) => item.code.toLowerCase() === payload.skuCode.trim().toLowerCase())) {
      throw new Error("SKU code sudah digunakan.");
    }

    const skuId = id("sku");
    const createdVariant: ProductVariantItem = {
      id: id("var"),
      productId: payload.productId,
      productName: product.name,
      variantName: payload.variantName.trim(),
      size: payload.size.trim(),
      color: payload.color.trim(),
      skuId,
      skuCode: payload.skuCode.trim(),
      unit: payload.unit?.trim() || "pcs"
    };
    const createdSku: SkuItem = {
      id: skuId,
      code: createdVariant.skuCode,
      productName: product.name,
      variantName: normalizeVariantName(createdVariant.variantName, createdVariant.size),
      unit: createdVariant.unit
    };

    variants = [createdVariant, ...variants];
    skus = [createdSku, ...skus];
    return createdVariant;
  },

  async updateVariant(variantId: string, payload: VariantSkuUpdatePayload): Promise<ProductVariantItem> {
    await sleep(120);
    const existing = findVariant(variantId);
    const targetProduct = payload.productId ? findProduct(payload.productId) : findProduct(existing.productId);
    const nextSkuCode = payload.skuCode?.trim() ?? existing.skuCode;
    if (nextSkuCode.toLowerCase() !== existing.skuCode.toLowerCase() && skus.some((item) => item.code.toLowerCase() === nextSkuCode.toLowerCase())) {
      throw new Error("SKU code sudah digunakan.");
    }

    const updated: ProductVariantItem = {
      ...existing,
      productId: targetProduct.id,
      productName: targetProduct.name,
      variantName: payload.variantName?.trim() ?? existing.variantName,
      size: payload.size?.trim() ?? existing.size,
      color: payload.color?.trim() ?? existing.color,
      skuCode: nextSkuCode,
      unit: payload.unit?.trim() ?? existing.unit
    };
    variants = variants.map((item) => (item.id === variantId ? updated : item));
    skus = skus.map((item) =>
      item.id === updated.skuId
        ? {
            ...item,
            code: updated.skuCode,
            unit: updated.unit,
            productName: updated.productName,
            variantName: normalizeVariantName(updated.variantName, updated.size)
          }
        : item
    );
    return updated;
  },

  async deleteVariant(variantId: string): Promise<{ ok: true }> {
    await sleep(120);
    const existing = findVariant(variantId);
    variants = variants.filter((item) => item.id !== variantId);
    if (existing.skuId) {
      skus = skus.filter((item) => item.id !== existing.skuId);
    }
    return { ok: true };
  },

  async skus(): Promise<SkuItem[]> {
    await sleep(80);
    return skus;
  },

  async warehouses(): Promise<WarehouseItem[]> {
    await sleep(80);
    return warehouses;
  },

  async createWarehouse(payload: WarehouseUpsertPayload): Promise<WarehouseItem> {
    await sleep(120);
    if (warehouses.some((item) => item.code.toLowerCase() === payload.code.trim().toLowerCase())) {
      throw new Error("Kode warehouse sudah digunakan.");
    }
    const created: WarehouseItem = {
      id: id("wh"),
      code: payload.code.trim(),
      name: payload.name.trim()
    };
    warehouses = [created, ...warehouses];
    return created;
  },

  async updateWarehouse(warehouseId: string, payload: WarehouseUpdatePayload): Promise<WarehouseItem> {
    await sleep(120);
    const existing = findWarehouse(warehouseId);
    const nextCode = payload.code?.trim() ?? existing.code;
    if (nextCode.toLowerCase() !== existing.code.toLowerCase() && warehouses.some((item) => item.id !== warehouseId && item.code.toLowerCase() === nextCode.toLowerCase())) {
      throw new Error("Kode warehouse sudah digunakan.");
    }
    const updated: WarehouseItem = {
      ...existing,
      code: nextCode,
      name: payload.name?.trim() ?? existing.name
    };
    warehouses = warehouses.map((item) => (item.id === warehouseId ? updated : item));
    locations = locations.map((item) =>
      item.warehouseId === warehouseId
        ? {
            ...item,
            warehouseCode: updated.code
          }
        : item
    );
    return updated;
  },

  async deleteWarehouse(warehouseId: string): Promise<{ ok: true }> {
    await sleep(120);
    if (locations.some((item) => item.warehouseId === warehouseId)) {
      throw new Error("Warehouse masih memiliki lokasi.");
    }
    warehouses = warehouses.filter((item) => item.id !== warehouseId);
    return { ok: true };
  },

  async locations(): Promise<LocationItem[]> {
    await sleep(80);
    return locations;
  },

  async createLocation(payload: LocationUpsertPayload): Promise<LocationItem> {
    await sleep(120);
    const warehouse = findWarehouse(payload.warehouseId);
    if (
      locations.some(
        (item) =>
          item.warehouseId === payload.warehouseId &&
          item.locationCode.toLowerCase() === payload.locationCode.trim().toLowerCase()
      )
    ) {
      throw new Error("Location code sudah digunakan pada warehouse ini.");
    }
    const created: LocationItem = {
      id: id("loc"),
      warehouseId: payload.warehouseId,
      warehouseCode: warehouse.code,
      locationCode: payload.locationCode.trim(),
      status: payload.status,
      capacity: payload.capacity
    };
    locations = [created, ...locations];
    return created;
  },

  async updateLocation(locationId: string, payload: LocationUpdatePayload): Promise<LocationItem> {
    await sleep(120);
    const existing = locations.find((item) => item.id === locationId);
    if (!existing) {
      throw new Error("Lokasi tidak ditemukan.");
    }
    const targetWarehouse = payload.warehouseId ? findWarehouse(payload.warehouseId) : findWarehouse(existing.warehouseId);
    const nextLocationCode = payload.locationCode?.trim() ?? existing.locationCode;
    if (
      nextLocationCode.toLowerCase() !== existing.locationCode.toLowerCase() &&
      locations.some(
        (item) =>
          item.id !== locationId &&
          item.warehouseId === targetWarehouse.id &&
          item.locationCode.toLowerCase() === nextLocationCode.toLowerCase()
      )
    ) {
      throw new Error("Location code sudah digunakan pada warehouse ini.");
    }
    const updated: LocationItem = {
      ...existing,
      warehouseId: targetWarehouse.id,
      warehouseCode: targetWarehouse.code,
      locationCode: nextLocationCode,
      status: payload.status ?? existing.status,
      capacity: payload.capacity ?? existing.capacity
    };
    locations = locations.map((item) => (item.id === locationId ? updated : item));
    return updated;
  },

  async deleteLocation(locationId: string): Promise<{ ok: true }> {
    await sleep(120);
    locations = locations.filter((item) => item.id !== locationId);
    return { ok: true };
  },

  async users(): Promise<UserItem[]> {
    await sleep(80);
    return users;
  },

  async createUser(payload: UserUpsertPayload): Promise<UserItem> {
    await sleep(120);
    if (payload.password.length < 8) {
      throw new Error("Password minimal 8 karakter.");
    }
    if (users.some((item) => item.email.toLowerCase() === payload.email.trim().toLowerCase())) {
      throw new Error("Email user sudah digunakan.");
    }
    const created: UserItem = {
      id: id("usr"),
      name: payload.name.trim(),
      email: payload.email.trim().toLowerCase(),
      role: payload.role,
      status: payload.status
    };
    users = [created, ...users];
    return created;
  },

  async updateUser(userId: string, payload: UserUpdatePayload): Promise<UserItem> {
    await sleep(120);
    const existing = findUser(userId);
    const nextEmail = payload.email?.trim().toLowerCase() ?? existing.email;
    if (nextEmail.toLowerCase() !== existing.email.toLowerCase() && users.some((item) => item.id !== userId && item.email.toLowerCase() === nextEmail.toLowerCase())) {
      throw new Error("Email user sudah digunakan.");
    }
    const updated: UserItem = {
      ...existing,
      name: payload.name?.trim() ?? existing.name,
      email: nextEmail,
      role: payload.role ?? existing.role,
      status: payload.status ?? existing.status
    };
    users = users.map((item) => (item.id === userId ? updated : item));
    return updated;
  },

  async deleteUser(userId: string): Promise<{ ok: true }> {
    await sleep(120);
    const existing = findUser(userId);
    if (existing.role === "SUPER_ADMIN" && users.filter((item) => item.role === "SUPER_ADMIN").length <= 1) {
      throw new Error("Minimal harus ada satu super admin.");
    }
    users = users.filter((item) => item.id !== userId);
    return { ok: true };
  },

  async roles(): Promise<Role[]> {
    await sleep(80);
    return [...ROLES];
  },

  async permissions(): Promise<string[]> {
    await sleep(80);
    return Object.values(PERMISSIONS);
  },

  async rolePermissions(): Promise<RolePermissionMatrixItem[]> {
    await sleep(80);
    return rolePermissions;
  },

  async updateRolePermissions(role: Role, permissionList: string[]): Promise<RolePermissionMatrixItem> {
    await sleep(120);
    const uniquePermissions = Array.from(new Set(permissionList));
    rolePermissions = rolePermissions.map((item) => (item.role === role ? { ...item, permissions: uniquePermissions } : item));
    const updated = rolePermissions.find((item) => item.role === role);
    if (!updated) {
      throw new Error("Role tidak ditemukan.");
    }
    return updated;
  },

  async adjustmentRequests(): Promise<AdjustmentRequestItem[]> {
    await sleep(80);
    return adjustmentRequests;
  },

  async createAdjustmentRequest(payload: Omit<AdjustmentRequestItem, "id" | "status" | "submittedAt">): Promise<AdjustmentRequestItem> {
    await sleep(120);
    const item: AdjustmentRequestItem = {
      id: `adj-${Date.now()}`,
      skuCode: payload.skuCode,
      locationCode: payload.locationCode,
      requestedQty: payload.requestedQty,
      reason: payload.reason,
      status: "PENDING",
      submittedAt: new Date().toISOString()
    };

    adjustmentRequests = [item, ...adjustmentRequests];
    return item;
  }
};
