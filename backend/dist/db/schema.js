"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.loginLogs = exports.auditLogs = exports.pickingListItems = exports.adjustmentApprovals = exports.stockOpnameLines = exports.stockOpnameSessions = exports.inventoryTransactionLines = exports.inventoryTransactions = exports.skuLocationStocks = exports.locations = exports.warehouses = exports.skus = exports.productVariants = exports.products = exports.rolePermissions = exports.userRoles = exports.users = exports.permissions = exports.roles = exports.pickingStatusEnum = exports.approvalStatusEnum = exports.approvalSourceTypeEnum = exports.stockOpnameStatusEnum = exports.inventoryTransactionStatusEnum = exports.inventoryTransactionTypeEnum = exports.locationStatusEnum = exports.userStatusEnum = void 0;
const drizzle_orm_1 = require("drizzle-orm");
const pg_core_1 = require("drizzle-orm/pg-core");
exports.userStatusEnum = (0, pg_core_1.pgEnum)("user_status", ["ACTIVE", "INACTIVE"]);
exports.locationStatusEnum = (0, pg_core_1.pgEnum)("location_status", ["ACTIVE", "HOLD"]);
exports.inventoryTransactionTypeEnum = (0, pg_core_1.pgEnum)("inventory_transaction_type", [
    "INBOUND",
    "OUTBOUND",
    "TRANSFER",
    "ADJUSTMENT",
    "RECONCILIATION"
]);
exports.inventoryTransactionStatusEnum = (0, pg_core_1.pgEnum)("inventory_transaction_status", ["POSTED", "DRAFT"]);
exports.stockOpnameStatusEnum = (0, pg_core_1.pgEnum)("stock_opname_status", ["DRAFT", "SUBMITTED", "CLOSED"]);
exports.approvalSourceTypeEnum = (0, pg_core_1.pgEnum)("approval_source_type", ["STOCK_OPNAME", "ADJUSTMENT"]);
exports.approvalStatusEnum = (0, pg_core_1.pgEnum)("approval_status", ["PENDING", "APPROVED", "REJECTED"]);
exports.pickingStatusEnum = (0, pg_core_1.pgEnum)("picking_status", ["OPEN", "PICKED"]);
exports.roles = (0, pg_core_1.pgTable)("roles", {
    id: (0, pg_core_1.uuid)("id").defaultRandom().primaryKey(),
    code: (0, pg_core_1.varchar)("code", { length: 64 }).notNull(),
    name: (0, pg_core_1.varchar)("name", { length: 120 }).notNull(),
    description: (0, pg_core_1.text)("description"),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)("updated_at", { withTimezone: true }).defaultNow().notNull()
}, (table) => [(0, pg_core_1.uniqueIndex)("roles_code_uq").on(table.code)]);
exports.permissions = (0, pg_core_1.pgTable)("permissions", {
    id: (0, pg_core_1.uuid)("id").defaultRandom().primaryKey(),
    code: (0, pg_core_1.varchar)("code", { length: 96 }).notNull(),
    name: (0, pg_core_1.varchar)("name", { length: 128 }).notNull(),
    description: (0, pg_core_1.text)("description"),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true }).defaultNow().notNull()
}, (table) => [(0, pg_core_1.uniqueIndex)("permissions_code_uq").on(table.code)]);
exports.users = (0, pg_core_1.pgTable)("users", {
    id: (0, pg_core_1.uuid)("id").defaultRandom().primaryKey(),
    name: (0, pg_core_1.varchar)("name", { length: 120 }).notNull(),
    email: (0, pg_core_1.varchar)("email", { length: 190 }).notNull(),
    passwordHash: (0, pg_core_1.text)("password_hash"),
    defaultRoleId: (0, pg_core_1.uuid)("default_role_id").references(() => exports.roles.id),
    status: (0, exports.userStatusEnum)("status").default("ACTIVE").notNull(),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)("updated_at", { withTimezone: true }).defaultNow().notNull()
}, (table) => [(0, pg_core_1.uniqueIndex)("users_email_uq").on(table.email)]);
exports.userRoles = (0, pg_core_1.pgTable)("user_roles", {
    userId: (0, pg_core_1.uuid)("user_id")
        .notNull()
        .references(() => exports.users.id, { onDelete: "cascade" }),
    roleId: (0, pg_core_1.uuid)("role_id")
        .notNull()
        .references(() => exports.roles.id, { onDelete: "cascade" }),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true }).defaultNow().notNull()
}, (table) => [(0, pg_core_1.primaryKey)({ columns: [table.userId, table.roleId], name: "user_roles_pk" })]);
exports.rolePermissions = (0, pg_core_1.pgTable)("role_permissions", {
    roleId: (0, pg_core_1.uuid)("role_id")
        .notNull()
        .references(() => exports.roles.id, { onDelete: "cascade" }),
    permissionId: (0, pg_core_1.uuid)("permission_id")
        .notNull()
        .references(() => exports.permissions.id, { onDelete: "cascade" }),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true }).defaultNow().notNull()
}, (table) => [(0, pg_core_1.primaryKey)({ columns: [table.roleId, table.permissionId], name: "role_permissions_pk" })]);
exports.products = (0, pg_core_1.pgTable)("products", {
    id: (0, pg_core_1.uuid)("id").defaultRandom().primaryKey(),
    name: (0, pg_core_1.varchar)("name", { length: 180 }).notNull(),
    category: (0, pg_core_1.varchar)("category", { length: 120 }).notNull(),
    isActive: (0, pg_core_1.boolean)("is_active").default(true).notNull(),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)("updated_at", { withTimezone: true }).defaultNow().notNull()
}, (table) => [(0, pg_core_1.uniqueIndex)("products_name_uq").on(table.name)]);
exports.productVariants = (0, pg_core_1.pgTable)("product_variants", {
    id: (0, pg_core_1.uuid)("id").defaultRandom().primaryKey(),
    productId: (0, pg_core_1.uuid)("product_id")
        .notNull()
        .references(() => exports.products.id, { onDelete: "cascade" }),
    variantName: (0, pg_core_1.varchar)("variant_name", { length: 180 }).notNull(),
    size: (0, pg_core_1.varchar)("size", { length: 32 }).notNull(),
    color: (0, pg_core_1.varchar)("color", { length: 64 }).notNull(),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)("updated_at", { withTimezone: true }).defaultNow().notNull()
}, (table) => [
    (0, pg_core_1.uniqueIndex)("variants_product_name_uq").on(table.productId, table.variantName),
    (0, pg_core_1.index)("variants_product_idx").on(table.productId)
]);
exports.skus = (0, pg_core_1.pgTable)("skus", {
    id: (0, pg_core_1.uuid)("id").defaultRandom().primaryKey(),
    variantId: (0, pg_core_1.uuid)("variant_id")
        .notNull()
        .references(() => exports.productVariants.id, { onDelete: "cascade" }),
    skuCode: (0, pg_core_1.varchar)("sku_code", { length: 120 }).notNull(),
    unit: (0, pg_core_1.varchar)("unit", { length: 24 }).default("pcs").notNull(),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)("updated_at", { withTimezone: true }).defaultNow().notNull()
}, (table) => [(0, pg_core_1.uniqueIndex)("skus_sku_code_uq").on(table.skuCode), (0, pg_core_1.uniqueIndex)("skus_variant_uq").on(table.variantId)]);
exports.warehouses = (0, pg_core_1.pgTable)("warehouses", {
    id: (0, pg_core_1.uuid)("id").defaultRandom().primaryKey(),
    code: (0, pg_core_1.varchar)("code", { length: 32 }).notNull(),
    name: (0, pg_core_1.varchar)("name", { length: 128 }).notNull(),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)("updated_at", { withTimezone: true }).defaultNow().notNull()
}, (table) => [(0, pg_core_1.uniqueIndex)("warehouses_code_uq").on(table.code)]);
exports.locations = (0, pg_core_1.pgTable)("locations", {
    id: (0, pg_core_1.uuid)("id").defaultRandom().primaryKey(),
    warehouseId: (0, pg_core_1.uuid)("warehouse_id")
        .notNull()
        .references(() => exports.warehouses.id, { onDelete: "cascade" }),
    locationCode: (0, pg_core_1.varchar)("location_code", { length: 64 }).notNull(),
    status: (0, exports.locationStatusEnum)("status").default("ACTIVE").notNull(),
    capacity: (0, pg_core_1.integer)("capacity").default(0).notNull(),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: (0, pg_core_1.timestamp)("updated_at", { withTimezone: true }).defaultNow().notNull()
}, (table) => [
    (0, pg_core_1.uniqueIndex)("locations_wh_code_uq").on(table.warehouseId, table.locationCode),
    (0, pg_core_1.index)("locations_warehouse_idx").on(table.warehouseId)
]);
exports.skuLocationStocks = (0, pg_core_1.pgTable)("sku_location_stocks", {
    skuId: (0, pg_core_1.uuid)("sku_id")
        .notNull()
        .references(() => exports.skus.id, { onDelete: "cascade" }),
    locationId: (0, pg_core_1.uuid)("location_id")
        .notNull()
        .references(() => exports.locations.id, { onDelete: "cascade" }),
    qty: (0, pg_core_1.integer)("qty").default(0).notNull(),
    updatedAt: (0, pg_core_1.timestamp)("updated_at", { withTimezone: true }).defaultNow().notNull()
}, (table) => [
    (0, pg_core_1.primaryKey)({ columns: [table.skuId, table.locationId], name: "sku_location_stocks_pk" }),
    (0, pg_core_1.check)("sku_location_stocks_qty_non_negative", (0, drizzle_orm_1.sql) `${table.qty} >= 0`)
]);
exports.inventoryTransactions = (0, pg_core_1.pgTable)("inventory_transactions", {
    id: (0, pg_core_1.uuid)("id").defaultRandom().primaryKey(),
    transactionCode: (0, pg_core_1.varchar)("transaction_code", { length: 64 }).notNull(),
    type: (0, exports.inventoryTransactionTypeEnum)("type").notNull(),
    status: (0, exports.inventoryTransactionStatusEnum)("status").default("POSTED").notNull(),
    note: (0, pg_core_1.text)("note"),
    createdByUserId: (0, pg_core_1.uuid)("created_by_user_id").references(() => exports.users.id),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true }).defaultNow().notNull()
}, (table) => [(0, pg_core_1.uniqueIndex)("inventory_transactions_code_uq").on(table.transactionCode), (0, pg_core_1.index)("inventory_transactions_type_idx").on(table.type)]);
exports.inventoryTransactionLines = (0, pg_core_1.pgTable)("inventory_transaction_lines", {
    id: (0, pg_core_1.uuid)("id").defaultRandom().primaryKey(),
    transactionId: (0, pg_core_1.uuid)("transaction_id")
        .notNull()
        .references(() => exports.inventoryTransactions.id, { onDelete: "cascade" }),
    skuId: (0, pg_core_1.uuid)("sku_id")
        .notNull()
        .references(() => exports.skus.id),
    sourceLocationId: (0, pg_core_1.uuid)("source_location_id").references(() => exports.locations.id),
    destinationLocationId: (0, pg_core_1.uuid)("destination_location_id").references(() => exports.locations.id),
    qty: (0, pg_core_1.integer)("qty").notNull(),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true }).defaultNow().notNull()
}, (table) => [
    (0, pg_core_1.index)("inventory_tx_lines_tx_idx").on(table.transactionId),
    (0, pg_core_1.check)("inventory_tx_lines_qty_positive", (0, drizzle_orm_1.sql) `${table.qty} > 0`),
    (0, pg_core_1.check)("inventory_tx_lines_src_dest_diff", (0, drizzle_orm_1.sql) `${table.sourceLocationId} is null or ${table.destinationLocationId} is null or ${table.sourceLocationId} <> ${table.destinationLocationId}`)
]);
exports.stockOpnameSessions = (0, pg_core_1.pgTable)("stock_opname_sessions", {
    id: (0, pg_core_1.uuid)("id").defaultRandom().primaryKey(),
    code: (0, pg_core_1.varchar)("code", { length: 64 }).notNull(),
    status: (0, exports.stockOpnameStatusEnum)("status").default("DRAFT").notNull(),
    createdByUserId: (0, pg_core_1.uuid)("created_by_user_id").references(() => exports.users.id),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true }).defaultNow().notNull(),
    submittedAt: (0, pg_core_1.timestamp)("submitted_at", { withTimezone: true }),
    closedAt: (0, pg_core_1.timestamp)("closed_at", { withTimezone: true })
}, (table) => [(0, pg_core_1.uniqueIndex)("stock_opname_sessions_code_uq").on(table.code)]);
exports.stockOpnameLines = (0, pg_core_1.pgTable)("stock_opname_lines", {
    id: (0, pg_core_1.uuid)("id").defaultRandom().primaryKey(),
    sessionId: (0, pg_core_1.uuid)("session_id")
        .notNull()
        .references(() => exports.stockOpnameSessions.id, { onDelete: "cascade" }),
    skuId: (0, pg_core_1.uuid)("sku_id")
        .notNull()
        .references(() => exports.skus.id),
    locationId: (0, pg_core_1.uuid)("location_id")
        .notNull()
        .references(() => exports.locations.id),
    systemQty: (0, pg_core_1.integer)("system_qty").notNull(),
    countedQty: (0, pg_core_1.integer)("counted_qty").notNull(),
    difference: (0, pg_core_1.integer)("difference").notNull(),
    requiresApproval: (0, pg_core_1.boolean)("requires_approval").default(false).notNull(),
    reconciled: (0, pg_core_1.boolean)("reconciled").default(false).notNull(),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true }).defaultNow().notNull()
}, (table) => [
    (0, pg_core_1.uniqueIndex)("stock_opname_lines_unique").on(table.sessionId, table.skuId, table.locationId),
    (0, pg_core_1.index)("stock_opname_lines_session_idx").on(table.sessionId)
]);
exports.adjustmentApprovals = (0, pg_core_1.pgTable)("adjustment_approvals", {
    id: (0, pg_core_1.uuid)("id").defaultRandom().primaryKey(),
    sourceType: (0, exports.approvalSourceTypeEnum)("source_type").notNull(),
    sourceCode: (0, pg_core_1.varchar)("source_code", { length: 64 }).notNull(),
    stockOpnameSessionId: (0, pg_core_1.uuid)("stock_opname_session_id").references(() => exports.stockOpnameSessions.id),
    stockOpnameLineId: (0, pg_core_1.uuid)("stock_opname_line_id").references(() => exports.stockOpnameLines.id),
    transactionId: (0, pg_core_1.uuid)("transaction_id").references(() => exports.inventoryTransactions.id),
    skuId: (0, pg_core_1.uuid)("sku_id").references(() => exports.skus.id),
    locationId: (0, pg_core_1.uuid)("location_id").references(() => exports.locations.id),
    requestedQty: (0, pg_core_1.integer)("requested_qty"),
    discrepancy: (0, pg_core_1.integer)("discrepancy").notNull(),
    status: (0, exports.approvalStatusEnum)("status").default("PENDING").notNull(),
    requestedByUserId: (0, pg_core_1.uuid)("requested_by_user_id").references(() => exports.users.id),
    reviewedByUserId: (0, pg_core_1.uuid)("reviewed_by_user_id").references(() => exports.users.id),
    reason: (0, pg_core_1.text)("reason"),
    submittedAt: (0, pg_core_1.timestamp)("submitted_at", { withTimezone: true }).defaultNow().notNull(),
    reviewedAt: (0, pg_core_1.timestamp)("reviewed_at", { withTimezone: true })
}, (table) => [(0, pg_core_1.index)("adjustment_approvals_status_idx").on(table.status), (0, pg_core_1.index)("adjustment_approvals_source_idx").on(table.sourceType, table.sourceCode)]);
exports.pickingListItems = (0, pg_core_1.pgTable)("picking_list_items", {
    id: (0, pg_core_1.uuid)("id").defaultRandom().primaryKey(),
    outboundTransactionId: (0, pg_core_1.uuid)("outbound_transaction_id")
        .notNull()
        .references(() => exports.inventoryTransactions.id, { onDelete: "cascade" }),
    skuId: (0, pg_core_1.uuid)("sku_id")
        .notNull()
        .references(() => exports.skus.id),
    locationId: (0, pg_core_1.uuid)("location_id")
        .notNull()
        .references(() => exports.locations.id),
    qty: (0, pg_core_1.integer)("qty").notNull(),
    status: (0, exports.pickingStatusEnum)("status").default("OPEN").notNull(),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true }).defaultNow().notNull()
}, (table) => [(0, pg_core_1.index)("picking_list_outbound_idx").on(table.outboundTransactionId)]);
exports.auditLogs = (0, pg_core_1.pgTable)("audit_logs", {
    id: (0, pg_core_1.uuid)("id").defaultRandom().primaryKey(),
    module: (0, pg_core_1.varchar)("module", { length: 80 }).notNull(),
    action: (0, pg_core_1.text)("action").notNull(),
    actorUserId: (0, pg_core_1.uuid)("actor_user_id").references(() => exports.users.id),
    actorName: (0, pg_core_1.varchar)("actor_name", { length: 120 }),
    ip: (0, pg_core_1.varchar)("ip", { length: 64 }),
    metadataJson: (0, pg_core_1.text)("metadata_json"),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true }).defaultNow().notNull()
}, (table) => [(0, pg_core_1.index)("audit_logs_created_idx").on(table.createdAt)]);
exports.loginLogs = (0, pg_core_1.pgTable)("login_logs", {
    id: (0, pg_core_1.uuid)("id").defaultRandom().primaryKey(),
    userId: (0, pg_core_1.uuid)("user_id").references(() => exports.users.id, { onDelete: "set null" }),
    actorName: (0, pg_core_1.varchar)("actor_name", { length: 120 }),
    roleCode: (0, pg_core_1.varchar)("role_code", { length: 64 }),
    ip: (0, pg_core_1.varchar)("ip", { length: 64 }),
    createdAt: (0, pg_core_1.timestamp)("created_at", { withTimezone: true }).defaultNow().notNull()
}, (table) => [(0, pg_core_1.index)("login_logs_created_idx").on(table.createdAt)]);
