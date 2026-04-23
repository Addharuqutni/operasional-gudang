import "dotenv/config";
import { hash } from "bcryptjs";
import { eq, inArray } from "drizzle-orm";
import { ROLE_PERMISSIONS, type Permission, type Role } from "../domain";
import { db, pool } from "./client";
import { permissions, rolePermissions, roles, userRoles, users } from "./schema";

const ROLE_SEED: Array<{ code: Role; name: string; description: string }> = [
  { code: "SUPER_ADMIN", name: "Super Admin", description: "Kontrol penuh sistem" },
  { code: "PRODUKSI", name: "User Produksi", description: "Inbound produksi" },
  { code: "GUDANG", name: "User Gudang", description: "Transfer, opname, adjustment" },
  { code: "DISTRIBUSI", name: "User Distribusi", description: "Outbound dan picking" }
];

export async function seedCoreDatabase(options?: { pruneUsersToSuperAdmin?: boolean }): Promise<void> {
  const pruneUsersToSuperAdmin = options?.pruneUsersToSuperAdmin ?? false;
  const permissionCodes = Array.from(new Set(Object.values(ROLE_PERMISSIONS).flat())) as Permission[];

  await db
    .insert(roles)
    .values(
      ROLE_SEED.map((item) => ({
        code: item.code,
        name: item.name,
        description: item.description,
        createdAt: new Date(),
        updatedAt: new Date()
      }))
    )
    .onConflictDoNothing({ target: roles.code });

  await db
    .insert(permissions)
    .values(
      permissionCodes.map((code) => ({
        code,
        name: code,
        description: `Permission ${code}`,
        createdAt: new Date()
      }))
    )
    .onConflictDoNothing({ target: permissions.code });

  const roleRows = await db.select({ id: roles.id, code: roles.code }).from(roles);
  const permissionRows = await db.select({ id: permissions.id, code: permissions.code }).from(permissions);
  const roleIdByCode = new Map(roleRows.map((item) => [item.code as Role, item.id]));
  const permissionIdByCode = new Map(permissionRows.map((item) => [item.code as Permission, item.id]));

  const mappings: Array<{ roleId: string; permissionId: string; createdAt: Date }> = [];
  for (const role of Object.keys(ROLE_PERMISSIONS) as Role[]) {
    const roleId = roleIdByCode.get(role);
    if (!roleId) {
      continue;
    }
    for (const permission of ROLE_PERMISSIONS[role]) {
      const permissionId = permissionIdByCode.get(permission);
      if (!permissionId) {
        continue;
      }
      mappings.push({ roleId, permissionId, createdAt: new Date() });
    }
  }

  if (mappings.length > 0) {
    await db.insert(rolePermissions).values(mappings).onConflictDoNothing();
  }

  const superAdminRoleId = roleIdByCode.get("SUPER_ADMIN");
  if (!superAdminRoleId) {
    throw new Error("Role SUPER_ADMIN tidak ditemukan setelah seed roles.");
  }

  const superAdminEmail = process.env.SUPER_ADMIN_EMAIL ?? "admin@gudang.local";
  const superAdminName = process.env.SUPER_ADMIN_NAME ?? "Super Admin";
  const superAdminPassword = process.env.SUPER_ADMIN_PASSWORD ?? "Admin123!";
  const superAdminPasswordHash = await hash(superAdminPassword, 10);

  const existingSuperAdmin = await db.select({ id: users.id }).from(users).where(eq(users.email, superAdminEmail)).limit(1);
  let superAdminUserId: string;

  if (existingSuperAdmin.length === 0) {
    const inserted = await db
      .insert(users)
      .values({
        name: superAdminName,
        email: superAdminEmail,
        passwordHash: superAdminPasswordHash,
        status: "ACTIVE",
        defaultRoleId: superAdminRoleId,
        createdAt: new Date(),
        updatedAt: new Date()
      })
      .returning({ id: users.id });
    superAdminUserId = inserted[0].id;
  } else {
    superAdminUserId = existingSuperAdmin[0].id;
    await db
      .update(users)
      .set({
        name: superAdminName,
        passwordHash: superAdminPasswordHash,
        status: "ACTIVE",
        defaultRoleId: superAdminRoleId,
        updatedAt: new Date()
      })
      .where(eq(users.id, superAdminUserId));
  }

  await db
    .insert(userRoles)
    .values({
      userId: superAdminUserId,
      roleId: superAdminRoleId,
      createdAt: new Date()
    })
    .onConflictDoNothing();

  if (pruneUsersToSuperAdmin) {
    const allUsers = await db.select({ id: users.id }).from(users);
    const toDelete = allUsers.map((row) => row.id).filter((id) => id !== superAdminUserId);

    if (toDelete.length > 0) {
      await db.delete(userRoles).where(inArray(userRoles.userId, toDelete));
      await db.delete(users).where(inArray(users.id, toDelete));
    }

    await db.delete(userRoles).where(eq(userRoles.userId, superAdminUserId));
    await db
      .insert(userRoles)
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
      await pool.end();
    });
}
