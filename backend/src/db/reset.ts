import "dotenv/config";
import { sql } from "drizzle-orm";
import { db, pool } from "./client";
import { seedCoreDatabase } from "./seed";

async function resetDatabase() {
  console.log("Resetting database (truncate + seed super admin)...");

  await db.execute(sql`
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

  await seedCoreDatabase({ pruneUsersToSuperAdmin: true });
  console.log("Database reset completed.");
}

resetDatabase()
  .catch((error) => {
    console.error("Database reset failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
