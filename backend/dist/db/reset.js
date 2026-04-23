"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const drizzle_orm_1 = require("drizzle-orm");
const client_1 = require("./client");
const seed_1 = require("./seed");
async function resetDatabase() {
    console.log("Resetting database (truncate + seed super admin)...");
    await client_1.db.execute((0, drizzle_orm_1.sql) `
    TRUNCATE TABLE
      public.picking_list_items,
      public.adjustment_approvals,
      public.stock_opname_lines,
      public.stock_opname_sessions,
      public.inventory_transaction_lines,
      public.inventory_transactions,
      public.sku_location_stocks,
      public.skus,
      public.product_variants,
      public.products,
      public.locations,
      public.warehouses,
      public.login_logs,
      public.audit_logs,
      public.user_roles,
      public.role_permissions,
      public.users,
      public.permissions,
      public.roles
    RESTART IDENTITY CASCADE
  `);
    await (0, seed_1.seedCoreDatabase)({ pruneUsersToSuperAdmin: true });
    console.log("Database reset completed.");
}
resetDatabase()
    .catch((error) => {
    console.error("Database reset failed:", error);
    process.exitCode = 1;
})
    .finally(async () => {
    await client_1.pool.end();
});
