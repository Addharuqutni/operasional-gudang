"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const migrator_1 = require("drizzle-orm/node-postgres/migrator");
const client_1 = require("./client");
async function runMigrations() {
    console.log("Running Drizzle migrations...");
    await (0, migrator_1.migrate)(client_1.db, { migrationsFolder: "./drizzle" });
    console.log("Migrations completed.");
}
runMigrations()
    .catch((error) => {
    console.error("Migration failed:", error);
    process.exitCode = 1;
})
    .finally(async () => {
    await client_1.pool.end();
});
