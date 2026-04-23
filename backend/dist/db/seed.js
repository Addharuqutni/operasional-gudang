"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.seedCoreDatabase = seedCoreDatabase;
require("dotenv/config");
const bcryptjs_1 = require("bcryptjs");
const drizzle_orm_1 = require("drizzle-orm");
const domain_1 = require("../domain");
const client_1 = require("./client");
const schema_1 = require("./schema");
const ROLE_SEED = [
    { code: "SUPER_ADMIN", name: "Super Admin", description: "Kontrol penuh sistem" },
    { code: "PRODUKSI", name: "User Produksi", description: "Inbound produksi" },
    { code: "GUDANG", name: "User Gudang", description: "Transfer, opname, adjustment" },
    { code: "DISTRIBUSI", name: "User Distribusi", description: "Outbound dan picking" }
];
async function seedCoreDatabase(options) {
    const pruneUsersToSuperAdmin = options?.pruneUsersToSuperAdmin ?? false;
    const permissionCodes = Array.from(new Set(Object.values(domain_1.ROLE_PERMISSIONS).flat()));
    await client_1.db
        .insert(schema_1.roles)
        .values(ROLE_SEED.map((item) => ({
        code: item.code,
        name: item.name,
        description: item.description,
        createdAt: new Date(),
        updatedAt: new Date()
    })))
        .onConflictDoNothing({ target: schema_1.roles.code });
    await client_1.db
        .insert(schema_1.permissions)
        .values(permissionCodes.map((code) => ({
        code,
        name: code,
        description: `Permission ${code}`,
        createdAt: new Date()
    })))
        .onConflictDoNothing({ target: schema_1.permissions.code });
    const roleRows = await client_1.db.select({ id: schema_1.roles.id, code: schema_1.roles.code }).from(schema_1.roles);
    const permissionRows = await client_1.db.select({ id: schema_1.permissions.id, code: schema_1.permissions.code }).from(schema_1.permissions);
    const roleIdByCode = new Map(roleRows.map((item) => [item.code, item.id]));
    const permissionIdByCode = new Map(permissionRows.map((item) => [item.code, item.id]));
    const mappings = [];
    for (const role of Object.keys(domain_1.ROLE_PERMISSIONS)) {
        const roleId = roleIdByCode.get(role);
        if (!roleId) {
            continue;
        }
        for (const permission of domain_1.ROLE_PERMISSIONS[role]) {
            const permissionId = permissionIdByCode.get(permission);
            if (!permissionId) {
                continue;
            }
            mappings.push({ roleId, permissionId, createdAt: new Date() });
        }
    }
    if (mappings.length > 0) {
        await client_1.db.insert(schema_1.rolePermissions).values(mappings).onConflictDoNothing();
    }
    const superAdminRoleId = roleIdByCode.get("SUPER_ADMIN");
    if (!superAdminRoleId) {
        throw new Error("Role SUPER_ADMIN tidak ditemukan setelah seed roles.");
    }
    const superAdminEmail = process.env.SUPER_ADMIN_EMAIL ?? "admin@gudang.local";
    const superAdminName = process.env.SUPER_ADMIN_NAME ?? "Super Admin";
    const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD ?? "Admin123!";
    const superAdminPasswordHash = await (0, bcryptjs_1.hash)(superAdminPassword, 10);
    const existingSuperAdmin = await client_1.db.select({ id: schema_1.users.id }).from(schema_1.users).where((0, drizzle_orm_1.eq)(schema_1.users.email, superAdminEmail)).limit(1);
    let superAdminUserId;
    if (existingSuperAdmin.length === 0) {
        const inserted = await client_1.db
            .insert(schema_1.users)
            .values({
            name: superAdminName,
            email: superAdminEmail,
            passwordHash: superAdminPasswordHash,
            status: "ACTIVE",
            defaultRoleId: superAdminRoleId,
            createdAt: new Date(),
            updatedAt: new Date()
        })
            .returning({ id: schema_1.users.id });
        superAdminUserId = inserted[0].id;
    }
    else {
        superAdminUserId = existingSuperAdmin[0].id;
        await client_1.db
            .update(schema_1.users)
            .set({
            name: superAdminName,
            passwordHash: superAdminPasswordHash,
            status: "ACTIVE",
            defaultRoleId: superAdminRoleId,
            updatedAt: new Date()
        })
            .where((0, drizzle_orm_1.eq)(schema_1.users.id, superAdminUserId));
    }
    await client_1.db
        .insert(schema_1.userRoles)
        .values({
        userId: superAdminUserId,
        roleId: superAdminRoleId,
        createdAt: new Date()
    })
        .onConflictDoNothing();
    if (pruneUsersToSuperAdmin) {
        const allUsers = await client_1.db.select({ id: schema_1.users.id }).from(schema_1.users);
        const toDelete = allUsers.map((row) => row.id).filter((id) => id !== superAdminUserId);
        if (toDelete.length > 0) {
            await client_1.db.delete(schema_1.userRoles).where((0, drizzle_orm_1.inArray)(schema_1.userRoles.userId, toDelete));
            await client_1.db.delete(schema_1.users).where((0, drizzle_orm_1.inArray)(schema_1.users.id, toDelete));
        }
        await client_1.db.delete(schema_1.userRoles).where((0, drizzle_orm_1.eq)(schema_1.userRoles.userId, superAdminUserId));
        await client_1.db
            .insert(schema_1.userRoles)
            .values({
            userId: superAdminUserId,
            roleId: superAdminRoleId,
            createdAt: new Date()
        })
            .onConflictDoNothing();
    }
    console.log(`Seed selesai. Super Admin: ${superAdminEmail}`);
}
async function runSeed() {
    console.log("Running core seed...");
    await seedCoreDatabase({ pruneUsersToSuperAdmin: true });
    console.log("Core seed completed.");
}
if (require.main === module) {
    runSeed()
        .catch((error) => {
        console.error("Seed failed:", error);
        process.exitCode = 1;
    })
        .finally(async () => {
        await client_1.pool.end();
    });
}
