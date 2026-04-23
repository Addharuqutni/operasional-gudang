"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = exports.pool = void 0;
require("dotenv/config");
const node_postgres_1 = require("drizzle-orm/node-postgres");
const pg_1 = require("pg");
const schema = require("./schema");
const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
    throw new Error("DATABASE_URL belum diset. Tambahkan di backend/.env.");
}
exports.pool = new pg_1.Pool({
    connectionString: databaseUrl
});
exports.db = (0, node_postgres_1.drizzle)(exports.pool, {
    schema
});
