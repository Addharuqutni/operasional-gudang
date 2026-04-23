import { sql } from "drizzle-orm";
import { boolean, check, index, integer, pgEnum, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid, varchar } from "drizzle-orm/pg-core";

export const userStatusEnum = pgEnum("user_status", ["ACTIVE", "INACTIVE"]);
export const locationStatusEnum = pgEnum("location_status", ["ACTIVE", "HOLD"]);
export const inventoryTransactionTypeEnum = pgEnum("inventory_transaction_type", [
  "INBOUND",
  "OUTBOUND",
  "TRANSFER",
  "ADJUSTMENT",
  "RECONCILIATION"
]);
export const inventoryTransactionStatusEnum = pgEnum("inventory_transaction_status", ["POSTED", "DRAFT"]);
export const stockOpnameStatusEnum = pgEnum("stock_opname_status", ["DRAFT", "SUBMITTED", "CLOSED"]);
export const approvalSourceTypeEnum = pgEnum("approval_source_type", ["STOCK_OPNAME", "ADJUSTMENT"]);
export const approvalStatusEnum = pgEnum("approval_status", ["PENDING", "APPROVED", "REJECTED"]);
export const pickingStatusEnum = pgEnum("picking_status", ["OPEN", "PICKED"]);

export const roles = pgTable(
  "roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: varchar("code", { length: 64 }).notNull(),
    name: varchar("name", { length: 120 }).notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [uniqueIndex("roles_code_uq").on(table.code)]
);

export const permissions = pgTable(
  "permissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: varchar("code", { length: 96 }).notNull(),
    name: varchar("name", { length: 128 }).notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [uniqueIndex("permissions_code_uq").on(table.code)]
);

export const users = pgTable(
  "users",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 120 }).notNull(),
    email: varchar("email", { length: 190 }).notNull(),
    passwordHash: text("password_hash"),
    defaultRoleId: uuid("default_role_id").references(() => roles.id),
    status: userStatusEnum("status").default("ACTIVE").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [uniqueIndex("users_email_uq").on(table.email)]
);

export const userRoles = pgTable(
  "user_roles",
  {
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [primaryKey({ columns: [table.userId, table.roleId], name: "user_roles_pk" })]
);

export const rolePermissions = pgTable(
  "role_permissions",
  {
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade" }),
    permissionId: uuid("permission_id")
      .notNull()
      .references(() => permissions.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [primaryKey({ columns: [table.roleId, table.permissionId], name: "role_permissions_pk" })]
);

export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: varchar("name", { length: 180 }).notNull(),
    category: varchar("category", { length: 120 }).notNull(),
    isActive: boolean("is_active").default(true).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [uniqueIndex("products_name_uq").on(table.name)]
);

export const productVariants = pgTable(
  "product_variants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    variantName: varchar("variant_name", { length: 180 }).notNull(),
    size: varchar("size", { length: 32 }).notNull(),
    color: varchar("color", { length: 64 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("variants_product_name_uq").on(table.productId, table.variantName),
    index("variants_product_idx").on(table.productId)
  ]
);

export const skus = pgTable(
  "skus",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade" }),
    skuCode: varchar("sku_code", { length: 120 }).notNull(),
    unit: varchar("unit", { length: 24 }).default("pcs").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [uniqueIndex("skus_sku_code_uq").on(table.skuCode), uniqueIndex("skus_variant_uq").on(table.variantId)]
);

export const warehouses = pgTable(
  "warehouses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: varchar("code", { length: 32 }).notNull(),
    name: varchar("name", { length: 128 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [uniqueIndex("warehouses_code_uq").on(table.code)]
);

export const locations = pgTable(
  "locations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "cascade" }),
    locationCode: varchar("location_code", { length: 64 }).notNull(),
    status: locationStatusEnum("status").default("ACTIVE").notNull(),
    capacity: integer("capacity").default(0).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("locations_wh_code_uq").on(table.warehouseId, table.locationCode),
    index("locations_warehouse_idx").on(table.warehouseId)
  ]
);

export const skuLocationStocks = pgTable(
  "sku_location_stocks",
  {
    skuId: uuid("sku_id")
      .notNull()
      .references(() => skus.id, { onDelete: "cascade" }),
    locationId: uuid("location_id")
      .notNull()
      .references(() => locations.id, { onDelete: "cascade" }),
    qty: integer("qty").default(0).notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    primaryKey({ columns: [table.skuId, table.locationId], name: "sku_location_stocks_pk" }),
    check("sku_location_stocks_qty_non_negative", sql`${table.qty} >= 0`)
  ]
);

export const inventoryTransactions = pgTable(
  "inventory_transactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    transactionCode: varchar("transaction_code", { length: 64 }).notNull(),
    type: inventoryTransactionTypeEnum("type").notNull(),
    status: inventoryTransactionStatusEnum("status").default("POSTED").notNull(),
    note: text("note"),
    createdByUserId: uuid("created_by_user_id").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [uniqueIndex("inventory_transactions_code_uq").on(table.transactionCode), index("inventory_transactions_type_idx").on(table.type)]
);

export const inventoryTransactionLines = pgTable(
  "inventory_transaction_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    transactionId: uuid("transaction_id")
      .notNull()
      .references(() => inventoryTransactions.id, { onDelete: "cascade" }),
    skuId: uuid("sku_id")
      .notNull()
      .references(() => skus.id),
    sourceLocationId: uuid("source_location_id").references(() => locations.id),
    destinationLocationId: uuid("destination_location_id").references(() => locations.id),
    qty: integer("qty").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    index("inventory_tx_lines_tx_idx").on(table.transactionId),
    check("inventory_tx_lines_qty_positive", sql`${table.qty} > 0`),
    check(
      "inventory_tx_lines_src_dest_diff",
      sql`${table.sourceLocationId} is null or ${table.destinationLocationId} is null or ${table.sourceLocationId} <> ${table.destinationLocationId}`
    )
  ]
);

export const stockOpnameSessions = pgTable(
  "stock_opname_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: varchar("code", { length: 64 }).notNull(),
    status: stockOpnameStatusEnum("status").default("DRAFT").notNull(),
    createdByUserId: uuid("created_by_user_id").references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }),
    closedAt: timestamp("closed_at", { withTimezone: true })
  },
  (table) => [uniqueIndex("stock_opname_sessions_code_uq").on(table.code)]
);

export const stockOpnameLines = pgTable(
  "stock_opname_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => stockOpnameSessions.id, { onDelete: "cascade" }),
    skuId: uuid("sku_id")
      .notNull()
      .references(() => skus.id),
    locationId: uuid("location_id")
      .notNull()
      .references(() => locations.id),
    systemQty: integer("system_qty").notNull(),
    countedQty: integer("counted_qty").notNull(),
    difference: integer("difference").notNull(),
    requiresApproval: boolean("requires_approval").default(false).notNull(),
    reconciled: boolean("reconciled").default(false).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [
    uniqueIndex("stock_opname_lines_unique").on(table.sessionId, table.skuId, table.locationId),
    index("stock_opname_lines_session_idx").on(table.sessionId)
  ]
);

export const adjustmentApprovals = pgTable(
  "adjustment_approvals",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sourceType: approvalSourceTypeEnum("source_type").notNull(),
    sourceCode: varchar("source_code", { length: 64 }).notNull(),
    stockOpnameSessionId: uuid("stock_opname_session_id").references(() => stockOpnameSessions.id),
    stockOpnameLineId: uuid("stock_opname_line_id").references(() => stockOpnameLines.id),
    transactionId: uuid("transaction_id").references(() => inventoryTransactions.id),
    skuId: uuid("sku_id").references(() => skus.id),
    locationId: uuid("location_id").references(() => locations.id),
    requestedQty: integer("requested_qty"),
    discrepancy: integer("discrepancy").notNull(),
    status: approvalStatusEnum("status").default("PENDING").notNull(),
    requestedByUserId: uuid("requested_by_user_id").references(() => users.id),
    reviewedByUserId: uuid("reviewed_by_user_id").references(() => users.id),
    reason: text("reason"),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).defaultNow().notNull(),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true })
  },
  (table) => [index("adjustment_approvals_status_idx").on(table.status), index("adjustment_approvals_source_idx").on(table.sourceType, table.sourceCode)]
);

export const pickingListItems = pgTable(
  "picking_list_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    outboundTransactionId: uuid("outbound_transaction_id")
      .notNull()
      .references(() => inventoryTransactions.id, { onDelete: "cascade" }),
    skuId: uuid("sku_id")
      .notNull()
      .references(() => skus.id),
    locationId: uuid("location_id")
      .notNull()
      .references(() => locations.id),
    qty: integer("qty").notNull(),
    status: pickingStatusEnum("status").default("OPEN").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [index("picking_list_outbound_idx").on(table.outboundTransactionId)]
);

export const auditLogs = pgTable(
  "audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    module: varchar("module", { length: 80 }).notNull(),
    action: text("action").notNull(),
    actorUserId: uuid("actor_user_id").references(() => users.id),
    actorName: varchar("actor_name", { length: 120 }),
    ip: varchar("ip", { length: 64 }),
    metadataJson: text("metadata_json"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [index("audit_logs_created_idx").on(table.createdAt)]
);

export const loginLogs = pgTable(
  "login_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "set null" }),
    actorName: varchar("actor_name", { length: 120 }),
    roleCode: varchar("role_code", { length: 64 }),
    ip: varchar("ip", { length: 64 }),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
  },
  (table) => [index("login_logs_created_idx").on(table.createdAt)]
);
