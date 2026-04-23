/**
 * Tujuan: Service data utama yang menangani business logic gudang dan query DB terpusat.
 * Caller: Controller domain melalui service tipis (auth/inventory/opname) atau langsung.
 * Dependensi: Drizzle client/schema, bcrypt, domain model, util SQL helper.
 * Main Functions: Operasi auth, master data, stock, transaksi inventory, opname, approval, dashboard, report, audit.
 * Side Effects: DB read/write lintas tabel, in-memory session cache, seed data saat boot, audit/login logging.
 */
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
  type OnModuleInit
} from "@nestjs/common";
import { compare, hash } from "bcryptjs";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { randomUUID } from "crypto";
import {
  DISCREPANCY_APPROVAL_THRESHOLD,
  ROLE_PERMISSIONS,
  type AdjustmentRequestItem,
  type AdjustmentRequestPayload,
  type ApprovalItem,
  type AuditLogItem,
  type AuthMe,
  type DashboardMetric,
  type InboundPayload,
  type InventoryTransactionItem,
  type InventoryTransactionLine,
  type LocationItem,
  type OutboundPayload,
  type Permission,
  type PickingListItem,
  type ProductItem,
  type ProductVariantItem,
  type ReportItem,
  type Role,
  type RolePermissionMatrixItem,
  type SkuItem,
  type StockByLocationItem,
  type StockOpnameLine,
  type StockOpnameSession,
  type StockSummaryItem,
  type TransferPayload,
  type UserItem,
  type WarehouseItem
} from "./domain";
import { db } from "./db/client";
import {
  adjustmentApprovals,
  auditLogs,
  inventoryTransactionLines,
  inventoryTransactions,
  locations,
  loginLogs,
  permissions,
  pickingListItems,
  productVariants,
  products,
  rolePermissions,
  roles,
  skuLocationStocks,
  skus,
  stockOpnameLines,
  stockOpnameSessions,
  userRoles,
  users,
  warehouses
} from "./db/schema";

interface Actor {
  id: string;
  name: string;
  email: string;
  role: Role;
}

interface SessionEntry {
  actor: Actor;
  expiresAt: number;
}

interface ResolvedSku {
  id: string;
  skuCode: string;
  productName: string;
  variantName: string;
}

interface ResolvedLocation {
  id: string;
  warehouseId: string;
  warehouseCode: string;
  locationCode: string;
  status: "ACTIVE" | "HOLD";
}

const ROLE_SEED: Array<{ code: Role; name: string; description: string }> = [
  { code: "SUPER_ADMIN", name: "Super Admin", description: "Kontrol penuh sistem" },
  { code: "PRODUKSI", name: "User Produksi", description: "Inbound produksi" },
  { code: "GUDANG", name: "User Gudang", description: "Transfer, opname, adjustment" },
  { code: "DISTRIBUSI", name: "User Distribusi", description: "Outbound dan picking" }
];

@Injectable()
export class DataStoreService implements OnModuleInit {
  private readonly logger = new Logger(DataStoreService.name);
  private readonly roleUserCache = new Map<Role, { id: string; name: string; email: string }>();
  private readonly rolePermissionCache = new Map<Role, Permission[]>();
  private readonly sessions = new Map<string, SessionEntry>();
  private readonly sessionTtlMs = Number.parseInt(process.env.AUTH_SESSION_TTL_MS ?? "28800000", 10);

  async onModuleInit(): Promise<void> {
    await this.seedIfNeeded();
    await this.refreshRoleUserCache();
    await this.refreshRolePermissionCache();
  }

  getPermissionsForRole(role: Role): Permission[] {
    return this.rolePermissionCache.get(role) ?? [];
  }

  async getPermissionsForRoleDb(role: Role): Promise<Permission[]> {
    const rows = await db
      .select({
        code: permissions.code
      })
      .from(rolePermissions)
      .innerJoin(roles, eq(rolePermissions.roleId, roles.id))
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(eq(roles.code, role));

    const mapped = Array.from(new Set(rows.map((row) => row.code as Permission)));
    this.rolePermissionCache.set(role, mapped);
    return mapped;
  }

  async hasPermissionForRole(role: Role, permission: Permission): Promise<boolean> {
    const permissions = await this.getPermissionsForRoleDb(role);
    return permissions.includes(permission);
  }

  hasPermission(role: Role, permission: Permission): boolean {
    return this.getPermissionsForRole(role).includes(permission);
  }

  async login(email: string, password: string, ip: string): Promise<AuthMe> {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) {
      throw new UnauthorizedException({
        message: "Email atau password tidak valid.",
        code: "INVALID_CREDENTIALS"
      });
    }

    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        status: users.status,
        passwordHash: users.passwordHash,
        roleCode: roles.code
      })
      .from(users)
      .leftJoin(roles, eq(users.defaultRoleId, roles.id))
      .where(eq(users.email, normalizedEmail))
      .limit(1);

    const found = rows[0];
    if (!found || found.status !== "ACTIVE" || !found.passwordHash) {
      throw new UnauthorizedException({
        message: "Email atau password salah.",
        code: "INVALID_CREDENTIALS"
      });
    }

    const isValidPassword = await compare(password, found.passwordHash);
    if (!isValidPassword) {
      throw new UnauthorizedException({
        message: "Email atau password salah.",
        code: "INVALID_CREDENTIALS"
      });
    }

    const role = this.coerceRole(found.roleCode);
    const actor: AuthMe = {
      id: found.id,
      name: found.name,
      email: found.email,
      role,
      permissions: this.getPermissionsForRole(role)
    };

    const authToken = this.issueSession(actor);
    await db.insert(loginLogs).values({
      userId: found.id,
      actorName: actor.name,
      roleCode: role,
      ip,
      createdAt: new Date()
    });
    return {
      ...actor,
      authToken
    };
  }

  meByToken(token: string): AuthMe {
    const actor = this.resolveActorByToken(token);
    return {
      ...actor,
      authToken: token
    };
  }

  resolveActorByToken(token: string): AuthMe {
    const actor = this.resolveSessionOrThrow(token);
    return {
      ...actor,
      permissions: this.getPermissionsForRole(actor.role)
    };
  }

  async logoutByToken(token: string, ip: string): Promise<{ ok: boolean }> {
    const actor = this.resolveSessionOrThrow(token);
    this.sessions.delete(token);
    await this.recordAudit("Auth", "Logout", actor, ip);
    return { ok: true };
  }

  async listProducts(): Promise<ProductItem[]> {
    const rows = await db.select().from(products).orderBy(asc(products.name));
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      category: row.category,
      status: row.isActive ? "ACTIVE" : "INACTIVE"
    }));
  }

  async listVariants(): Promise<ProductVariantItem[]> {
    const rows = await db
      .select({
        id: productVariants.id,
        productId: products.id,
        productName: products.name,
        variantName: productVariants.variantName,
        size: productVariants.size,
        color: productVariants.color,
        skuId: skus.id,
        skuCode: skus.skuCode,
        unit: skus.unit
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .leftJoin(skus, eq(skus.variantId, productVariants.id))
      .orderBy(asc(products.name), asc(productVariants.variantName));

    return rows.map((row) => ({
      id: row.id,
      productId: row.productId,
      productName: row.productName,
      variantName: row.variantName,
      size: row.size,
      color: row.color,
      skuId: row.skuId,
      skuCode: row.skuCode ?? "-",
      unit: row.unit ?? "pcs"
    }));
  }

  async listSkus(): Promise<SkuItem[]> {
    const rows = await db
      .select({
        id: skus.id,
        code: skus.skuCode,
        productName: products.name,
        variantName: productVariants.variantName,
        unit: skus.unit
      })
      .from(skus)
      .innerJoin(productVariants, eq(skus.variantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .orderBy(asc(skus.skuCode));

    return rows.map((row) => ({
      id: row.id,
      code: row.code,
      productName: row.productName,
      variantName: row.variantName,
      unit: row.unit
    }));
  }

  async listWarehouses(): Promise<WarehouseItem[]> {
    const rows = await db.select().from(warehouses).orderBy(asc(warehouses.code));
    return rows.map((row) => ({ id: row.id, code: row.code, name: row.name }));
  }

  async listLocations(): Promise<LocationItem[]> {
    const rows = await db
      .select({
        id: locations.id,
        warehouseId: locations.warehouseId,
        warehouseCode: warehouses.code,
        locationCode: locations.locationCode,
        status: locations.status,
        capacity: locations.capacity
      })
      .from(locations)
      .innerJoin(warehouses, eq(locations.warehouseId, warehouses.id))
      .orderBy(asc(warehouses.code), asc(locations.locationCode));

    return rows.map((row) => ({
      id: row.id,
      warehouseId: row.warehouseId,
      warehouseCode: row.warehouseCode,
      locationCode: row.locationCode,
      status: row.status,
      capacity: row.capacity
    }));
  }

  async listUsers(): Promise<UserItem[]> {
    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        roleCode: roles.code,
        status: users.status
      })
      .from(users)
      .leftJoin(roles, eq(users.defaultRoleId, roles.id))
      .orderBy(asc(users.name));

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      email: row.email,
      role: this.coerceRole(row.roleCode),
      status: row.status
    }));
  }

  async listRoles(): Promise<Role[]> {
    const rows = await db.select({ code: roles.code }).from(roles).orderBy(asc(roles.code));
    return rows.map((row) => this.coerceRole(row.code));
  }

  async listPermissions(): Promise<Permission[]> {
    const rows = await db.select({ code: permissions.code }).from(permissions).orderBy(asc(permissions.code));
    return rows.map((row) => row.code as Permission);
  }

  async listRolePermissionMatrix(): Promise<RolePermissionMatrixItem[]> {
    const roleRows = await this.listRoles();
    const mappingRows = await db
      .select({
        roleCode: roles.code,
        permissionCode: permissions.code
      })
      .from(rolePermissions)
      .innerJoin(roles, eq(rolePermissions.roleId, roles.id))
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id));

    const map = new Map<Role, Permission[]>(roleRows.map((role) => [role, []]));
    for (const row of mappingRows) {
      const role = this.coerceRole(row.roleCode);
      const current = map.get(role) ?? [];
      const permission = row.permissionCode as Permission;
      if (!current.includes(permission)) {
        current.push(permission);
      }
      map.set(role, current);
    }

    return roleRows.map((role) => ({
      role,
      permissions: map.get(role) ?? []
    }));
  }

  async createProduct(payload: { name: string; category: string; status: "ACTIVE" | "INACTIVE" }, actor: Actor, ip: string): Promise<ProductItem> {
    const name = payload.name.trim();
    const category = payload.category.trim();

    try {
      const inserted = await db
        .insert(products)
        .values({
          name,
          category,
          isActive: payload.status === "ACTIVE",
          createdAt: new Date(),
          updatedAt: new Date()
        })
        .returning();

      const row = inserted[0];
      await this.recordAudit("Master Product", `Create product ${row.name}`, actor, ip);
      return {
        id: row.id,
        name: row.name,
        category: row.category,
        status: row.isActive ? "ACTIVE" : "INACTIVE"
      };
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException("Nama product sudah digunakan.");
      }
      throw error;
    }
  }

  async updateProduct(
    id: string,
    payload: { name?: string; category?: string; status?: "ACTIVE" | "INACTIVE" },
    actor: Actor,
    ip: string
  ): Promise<ProductItem> {
    const updates: Partial<typeof products.$inferInsert> = {
      updatedAt: new Date()
    };

    if (payload.name !== undefined) {
      updates.name = payload.name.trim();
    }
    if (payload.category !== undefined) {
      updates.category = payload.category.trim();
    }
    if (payload.status !== undefined) {
      updates.isActive = payload.status === "ACTIVE";
    }

    if (Object.keys(updates).length === 1) {
      throw new BadRequestException("Tidak ada perubahan data product.");
    }

    try {
      const updated = await db.update(products).set(updates).where(eq(products.id, id)).returning();
      if (!updated[0]) {
        throw new NotFoundException("Product tidak ditemukan.");
      }

      await this.recordAudit("Master Product", `Update product ${updated[0].name}`, actor, ip);
      return {
        id: updated[0].id,
        name: updated[0].name,
        category: updated[0].category,
        status: updated[0].isActive ? "ACTIVE" : "INACTIVE"
      };
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException("Nama product sudah digunakan.");
      }
      throw error;
    }
  }

  async deleteProduct(id: string, actor: Actor, ip: string): Promise<{ ok: true }> {
    const variantCountRows = await db
      .select({ count: sql<number>`count(*)` })
      .from(productVariants)
      .where(eq(productVariants.productId, id));
    if (this.asNumber(variantCountRows[0]?.count) > 0) {
      throw new ConflictException("Product masih memiliki variant. Hapus variant terlebih dahulu.");
    }

    const deleted = await db.delete(products).where(eq(products.id, id)).returning({ name: products.name });
    if (!deleted[0]) {
      throw new NotFoundException("Product tidak ditemukan.");
    }

    await this.recordAudit("Master Product", `Delete product ${deleted[0].name}`, actor, ip);
    return { ok: true };
  }

  async createVariantWithSku(
    payload: {
      productId: string;
      variantName: string;
      size: string;
      color: string;
      skuCode: string;
      unit?: string;
    },
    actor: Actor,
    ip: string
  ): Promise<ProductVariantItem> {
    const productRow = await db.select({ id: products.id }).from(products).where(eq(products.id, payload.productId)).limit(1);
    if (!productRow[0]) {
      throw new NotFoundException("Product untuk variant tidak ditemukan.");
    }

    try {
      const insertedVariantId = await db.transaction(async (tx) => {
        const variantInserted = await tx
          .insert(productVariants)
          .values({
            productId: payload.productId,
            variantName: payload.variantName.trim(),
            size: payload.size.trim(),
            color: payload.color.trim(),
            createdAt: new Date(),
            updatedAt: new Date()
          })
          .returning({ id: productVariants.id });

        await tx.insert(skus).values({
          variantId: variantInserted[0].id,
          skuCode: payload.skuCode.trim(),
          unit: payload.unit?.trim() || "pcs",
          createdAt: new Date(),
          updatedAt: new Date()
        });

        return variantInserted[0].id;
      });

      const created = await this.getVariantByIdOrThrow(insertedVariantId);
      await this.recordAudit("Master Variant", `Create variant ${created.variantName}`, actor, ip);
      return created;
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException("Variant atau SKU code sudah digunakan.");
      }
      throw error;
    }
  }

  async updateVariantWithSku(
    id: string,
    payload: {
      productId?: string;
      variantName?: string;
      size?: string;
      color?: string;
      skuCode?: string;
      unit?: string;
    },
    actor: Actor,
    ip: string
  ): Promise<ProductVariantItem> {
    const existing = await this.getVariantByIdOrThrow(id);
    if (payload.productId) {
      const productExists = await db.select({ id: products.id }).from(products).where(eq(products.id, payload.productId)).limit(1);
      if (!productExists[0]) {
        throw new NotFoundException("Product tujuan variant tidak ditemukan.");
      }
    }

    const variantUpdates: Partial<typeof productVariants.$inferInsert> = {
      updatedAt: new Date()
    };
    if (payload.productId !== undefined) {
      variantUpdates.productId = payload.productId;
    }
    if (payload.variantName !== undefined) {
      variantUpdates.variantName = payload.variantName.trim();
    }
    if (payload.size !== undefined) {
      variantUpdates.size = payload.size.trim();
    }
    if (payload.color !== undefined) {
      variantUpdates.color = payload.color.trim();
    }

    const skuUpdates: Partial<typeof skus.$inferInsert> = {
      updatedAt: new Date()
    };
    if (payload.skuCode !== undefined) {
      skuUpdates.skuCode = payload.skuCode.trim();
    }
    if (payload.unit !== undefined) {
      skuUpdates.unit = payload.unit.trim();
    }

    const hasVariantChange = Object.keys(variantUpdates).length > 1;
    const hasSkuChange = Object.keys(skuUpdates).length > 1;
    if (!hasVariantChange && !hasSkuChange) {
      throw new BadRequestException("Tidak ada perubahan variant/SKU.");
    }

    try {
      await db.transaction(async (tx) => {
        if (hasVariantChange) {
          await tx.update(productVariants).set(variantUpdates).where(eq(productVariants.id, id));
        }

        if (hasSkuChange) {
          const existingSku = await tx.select({ id: skus.id }).from(skus).where(eq(skus.variantId, id)).limit(1);
          if (existingSku[0]) {
            await tx.update(skus).set(skuUpdates).where(eq(skus.variantId, id));
          } else {
            await tx.insert(skus).values({
              variantId: id,
              skuCode: payload.skuCode?.trim() || existing.skuCode,
              unit: payload.unit?.trim() || existing.unit || "pcs",
              createdAt: new Date(),
              updatedAt: new Date()
            });
          }
        }
      });

      const updated = await this.getVariantByIdOrThrow(id);
      await this.recordAudit("Master Variant", `Update variant ${updated.variantName}`, actor, ip);
      return updated;
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException("Variant atau SKU code sudah digunakan.");
      }
      throw error;
    }
  }

  async deleteVariant(id: string, actor: Actor, ip: string): Promise<{ ok: true }> {
    const existing = await this.getVariantByIdOrThrow(id);
    try {
      const deleted = await db.delete(productVariants).where(eq(productVariants.id, id)).returning({ id: productVariants.id });
      if (!deleted[0]) {
        throw new NotFoundException("Variant tidak ditemukan.");
      }
    } catch (error) {
      if (this.isForeignKeyViolation(error)) {
        throw new ConflictException("Variant/SKU sudah dipakai transaksi atau stok.");
      }
      throw error;
    }

    await this.recordAudit("Master Variant", `Delete variant ${existing.variantName}`, actor, ip);
    return { ok: true };
  }

  async createWarehouse(payload: { code: string; name: string }, actor: Actor, ip: string): Promise<WarehouseItem> {
    try {
      const inserted = await db
        .insert(warehouses)
        .values({
          code: payload.code.trim(),
          name: payload.name.trim(),
          createdAt: new Date(),
          updatedAt: new Date()
        })
        .returning();

      await this.recordAudit("Master Warehouse", `Create warehouse ${inserted[0].code}`, actor, ip);
      return { id: inserted[0].id, code: inserted[0].code, name: inserted[0].name };
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException("Kode warehouse sudah digunakan.");
      }
      throw error;
    }
  }

  async updateWarehouse(id: string, payload: { code?: string; name?: string }, actor: Actor, ip: string): Promise<WarehouseItem> {
    const updates: Partial<typeof warehouses.$inferInsert> = {
      updatedAt: new Date()
    };
    if (payload.code !== undefined) {
      updates.code = payload.code.trim();
    }
    if (payload.name !== undefined) {
      updates.name = payload.name.trim();
    }

    if (Object.keys(updates).length === 1) {
      throw new BadRequestException("Tidak ada perubahan data warehouse.");
    }

    try {
      const updated = await db.update(warehouses).set(updates).where(eq(warehouses.id, id)).returning();
      if (!updated[0]) {
        throw new NotFoundException("Warehouse tidak ditemukan.");
      }

      await this.recordAudit("Master Warehouse", `Update warehouse ${updated[0].code}`, actor, ip);
      return { id: updated[0].id, code: updated[0].code, name: updated[0].name };
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException("Kode warehouse sudah digunakan.");
      }
      throw error;
    }
  }

  async deleteWarehouse(id: string, actor: Actor, ip: string): Promise<{ ok: true }> {
    const locationCountRows = await db
      .select({ count: sql<number>`count(*)` })
      .from(locations)
      .where(eq(locations.warehouseId, id));
    if (this.asNumber(locationCountRows[0]?.count) > 0) {
      throw new ConflictException("Warehouse masih memiliki lokasi. Hapus lokasi terlebih dahulu.");
    }

    const deleted = await db.delete(warehouses).where(eq(warehouses.id, id)).returning({ code: warehouses.code });
    if (!deleted[0]) {
      throw new NotFoundException("Warehouse tidak ditemukan.");
    }

    await this.recordAudit("Master Warehouse", `Delete warehouse ${deleted[0].code}`, actor, ip);
    return { ok: true };
  }

  async createLocation(
    payload: { warehouseId: string; locationCode: string; status: "ACTIVE" | "HOLD"; capacity: number },
    actor: Actor,
    ip: string
  ): Promise<LocationItem> {
    const wh = await db.select({ id: warehouses.id }).from(warehouses).where(eq(warehouses.id, payload.warehouseId)).limit(1);
    if (!wh[0]) {
      throw new NotFoundException("Warehouse untuk lokasi tidak ditemukan.");
    }

    try {
      const inserted = await db
        .insert(locations)
        .values({
          warehouseId: payload.warehouseId,
          locationCode: payload.locationCode.trim(),
          status: payload.status,
          capacity: payload.capacity,
          createdAt: new Date(),
          updatedAt: new Date()
        })
        .returning({ id: locations.id });

      const created = await this.getLocationItemByIdOrThrow(inserted[0].id);
      await this.recordAudit("Master Location", `Create location ${created.locationCode}`, actor, ip);
      return created;
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException("Location code sudah dipakai di warehouse tersebut.");
      }
      throw error;
    }
  }

  async updateLocation(
    id: string,
    payload: { warehouseId?: string; locationCode?: string; status?: "ACTIVE" | "HOLD"; capacity?: number },
    actor: Actor,
    ip: string
  ): Promise<LocationItem> {
    const existing = await this.getLocationItemByIdOrThrow(id);
    if (payload.warehouseId) {
      const wh = await db.select({ id: warehouses.id }).from(warehouses).where(eq(warehouses.id, payload.warehouseId)).limit(1);
      if (!wh[0]) {
        throw new NotFoundException("Warehouse tujuan lokasi tidak ditemukan.");
      }
    }

    const updates: Partial<typeof locations.$inferInsert> = {
      updatedAt: new Date()
    };
    if (payload.warehouseId !== undefined) {
      updates.warehouseId = payload.warehouseId;
    }
    if (payload.locationCode !== undefined) {
      updates.locationCode = payload.locationCode.trim();
    }
    if (payload.status !== undefined) {
      updates.status = payload.status;
    }
    if (payload.capacity !== undefined) {
      updates.capacity = payload.capacity;
    }

    if (Object.keys(updates).length === 1) {
      throw new BadRequestException("Tidak ada perubahan data lokasi.");
    }

    try {
      const updated = await db.update(locations).set(updates).where(eq(locations.id, id)).returning({ id: locations.id });
      if (!updated[0]) {
        throw new NotFoundException("Lokasi tidak ditemukan.");
      }
      const updatedItem = await this.getLocationItemByIdOrThrow(id);
      await this.recordAudit("Master Location", `Update location ${existing.locationCode} -> ${updatedItem.locationCode}`, actor, ip);
      return updatedItem;
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException("Location code sudah dipakai di warehouse tersebut.");
      }
      if (this.isForeignKeyViolation(error)) {
        throw new ConflictException("Lokasi tidak bisa dipindah warehouse karena sudah dipakai transaksi/stok.");
      }
      throw error;
    }
  }

  async deleteLocation(id: string, actor: Actor, ip: string): Promise<{ ok: true }> {
    const current = await this.getLocationItemByIdOrThrow(id);
    const stockCountRows = await db
      .select({ count: sql<number>`count(*)` })
      .from(skuLocationStocks)
      .where(eq(skuLocationStocks.locationId, id));
    if (this.asNumber(stockCountRows[0]?.count) > 0) {
      throw new ConflictException("Lokasi masih memiliki stok.");
    }

    try {
      const deleted = await db.delete(locations).where(eq(locations.id, id)).returning({ id: locations.id });
      if (!deleted[0]) {
        throw new NotFoundException("Lokasi tidak ditemukan.");
      }
    } catch (error) {
      if (this.isForeignKeyViolation(error)) {
        throw new ConflictException("Lokasi sudah dipakai transaksi dan tidak dapat dihapus.");
      }
      throw error;
    }

    await this.recordAudit("Master Location", `Delete location ${current.locationCode}`, actor, ip);
    return { ok: true };
  }

  async createUser(
    payload: { name: string; email: string; password: string; role: Role; status: "ACTIVE" | "INACTIVE" },
    actor: Actor,
    ip: string
  ): Promise<UserItem> {
    const roleId = await this.getRoleIdOrThrow(payload.role);
    const passwordHash = await hash(payload.password, 10);
    try {
      const inserted = await db.transaction(async (tx) => {
        const userRows = await tx
          .insert(users)
          .values({
            name: payload.name.trim(),
            email: payload.email.trim().toLowerCase(),
            passwordHash,
            status: payload.status,
            defaultRoleId: roleId,
            createdAt: new Date(),
            updatedAt: new Date()
          })
          .returning({ id: users.id, name: users.name, email: users.email, status: users.status });

        await tx.insert(userRoles).values({
          userId: userRows[0].id,
          roleId,
          createdAt: new Date()
        });

        return userRows[0];
      });

      await this.refreshRoleUserCache();
      await this.recordAudit("Master User", `Create user ${inserted.email}`, actor, ip);

      return {
        id: inserted.id,
        name: inserted.name,
        email: inserted.email,
        role: payload.role,
        status: inserted.status
      };
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException("Email user sudah digunakan.");
      }
      throw error;
    }
  }

  async updateUser(
    id: string,
    payload: { name?: string; email?: string; password?: string; role?: Role; status?: "ACTIVE" | "INACTIVE" },
    actor: Actor,
    ip: string
  ): Promise<UserItem> {
    const existing = await this.getUserItemByIdOrThrow(id);

    if (id === actor.id && payload.status === "INACTIVE") {
      throw new ConflictException("Tidak bisa menonaktifkan akun sendiri.");
    }
    if (id === actor.id && payload.role !== undefined && payload.role !== existing.role) {
      throw new ConflictException("Tidak bisa mengubah role akun sendiri.");
    }

    const willDemoteSuperAdmin = existing.role === "SUPER_ADMIN" && payload.role !== undefined && payload.role !== "SUPER_ADMIN";
    const willDeactivateSuperAdmin = existing.role === "SUPER_ADMIN" && payload.status === "INACTIVE";
    if (willDemoteSuperAdmin || willDeactivateSuperAdmin) {
      const superAdminCountRows = await db
        .select({ count: sql<number>`count(*)` })
        .from(users)
        .innerJoin(roles, eq(users.defaultRoleId, roles.id))
        .where(and(eq(roles.code, "SUPER_ADMIN"), eq(users.status, "ACTIVE")));

      if (this.asNumber(superAdminCountRows[0]?.count) <= 1) {
        throw new ConflictException("Minimal harus ada satu user super admin aktif.");
      }
    }

    const updates: Partial<typeof users.$inferInsert> = {
      updatedAt: new Date()
    };

    if (payload.name !== undefined) {
      updates.name = payload.name.trim();
    }
    if (payload.email !== undefined) {
      updates.email = payload.email.trim().toLowerCase();
    }
    if (payload.status !== undefined) {
      updates.status = payload.status;
    }
    if (payload.password !== undefined) {
      updates.passwordHash = await hash(payload.password, 10);
    }

    const hasUserChange = Object.keys(updates).length > 1;
    const hasRoleChange = payload.role !== undefined && payload.role !== existing.role;
    if (!hasUserChange && !hasRoleChange) {
      throw new BadRequestException("Tidak ada perubahan data user.");
    }

    const roleId = hasRoleChange ? await this.getRoleIdOrThrow(payload.role!) : null;

    try {
      await db.transaction(async (tx) => {
        if (hasUserChange || hasRoleChange) {
          await tx
            .update(users)
            .set({
              ...updates,
              ...(hasRoleChange ? { defaultRoleId: roleId } : {})
            })
            .where(eq(users.id, id));
        }

        if (hasRoleChange && roleId) {
          await tx.delete(userRoles).where(eq(userRoles.userId, id));
          await tx.insert(userRoles).values({
            userId: id,
            roleId,
            createdAt: new Date()
          });
        }
      });
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException("Email user sudah digunakan.");
      }
      throw error;
    }

    await this.refreshRoleUserCache();
    const updated = await this.getUserItemByIdOrThrow(id);
    await this.recordAudit("Master User", `Update user ${updated.email}`, actor, ip);
    return updated;
  }

  async deleteUser(id: string, actor: Actor, ip: string): Promise<{ ok: true }> {
    const existing = await this.getUserItemByIdOrThrow(id);
    if (id === actor.id) {
      throw new ConflictException("Tidak bisa menghapus akun sendiri.");
    }

    if (existing.role === "SUPER_ADMIN") {
      const superAdminCountRows = await db
        .select({ count: sql<number>`count(*)` })
        .from(users)
        .innerJoin(roles, eq(users.defaultRoleId, roles.id))
        .where(eq(roles.code, "SUPER_ADMIN"));
      if (this.asNumber(superAdminCountRows[0]?.count) <= 1) {
        throw new ConflictException("Minimal harus ada satu user super admin.");
      }
    }

    try {
      const deleted = await db.delete(users).where(eq(users.id, id)).returning({ id: users.id });
      if (!deleted[0]) {
        throw new NotFoundException("User tidak ditemukan.");
      }
    } catch (error) {
      if (this.isForeignKeyViolation(error)) {
        throw new ConflictException("User sudah dipakai transaksi/audit dan tidak dapat dihapus.");
      }
      throw error;
    }

    await this.refreshRoleUserCache();
    await this.recordAudit("Master User", `Delete user ${existing.email}`, actor, ip);
    return { ok: true };
  }

  async updateRolePermissions(roleCode: Role, permissionCodes: Permission[], actor: Actor, ip: string): Promise<RolePermissionMatrixItem> {
    const roleId = await this.getRoleIdOrThrow(roleCode);
    const deduped = Array.from(new Set(permissionCodes));

    const permissionRows = deduped.length
      ? await db.select({ id: permissions.id, code: permissions.code }).from(permissions).where(inArray(permissions.code, deduped))
      : [];
    const found = new Set(permissionRows.map((row) => row.code as Permission));
    const missing = deduped.filter((code) => !found.has(code));
    if (missing.length > 0) {
      throw new BadRequestException(`Permission tidak valid: ${missing.join(", ")}`);
    }

    await db.transaction(async (tx) => {
      await tx.delete(rolePermissions).where(eq(rolePermissions.roleId, roleId));
      if (permissionRows.length > 0) {
        await tx.insert(rolePermissions).values(
          permissionRows.map((item) => ({
            roleId,
            permissionId: item.id,
            createdAt: new Date()
          }))
        );
      }
    });

    await this.refreshRolePermissionCache();
    await this.recordAudit("Master Role", `Update role permissions ${roleCode}`, actor, ip);
    return {
      role: roleCode,
      permissions: deduped
    };
  }

  async getStocksByLocation(): Promise<StockByLocationItem[]> {
    const rows = await db
      .select({
        skuId: skus.id,
        skuCode: skus.skuCode,
        locationCode: locations.locationCode,
        warehouseCode: warehouses.code,
        qty: skuLocationStocks.qty
      })
      .from(skuLocationStocks)
      .innerJoin(skus, eq(skuLocationStocks.skuId, skus.id))
      .innerJoin(locations, eq(skuLocationStocks.locationId, locations.id))
      .innerJoin(warehouses, eq(locations.warehouseId, warehouses.id))
      .orderBy(asc(skus.skuCode), asc(locations.locationCode));

    return rows.map((row) => ({
      skuId: row.skuId,
      skuCode: row.skuCode,
      locationCode: row.locationCode,
      warehouseCode: row.warehouseCode,
      qty: row.qty,
      status: this.stockStatus(row.qty)
    }));
  }

  async getStocksSummary(): Promise<StockSummaryItem[]> {
    const byLocation = await this.getStocksByLocation();
    const skuRows = await this.listSkus();
    const skuMap = new Map(skuRows.map((item) => [item.id, item]));
    const map = new Map<string, { skuId: string; skuCode: string; totalQty: number; activeLocations: Set<string> }>();

    for (const row of byLocation) {
      const current = map.get(row.skuId) ?? {
        skuId: row.skuId,
        skuCode: row.skuCode,
        totalQty: 0,
        activeLocations: new Set<string>()
      };
      current.totalQty += row.qty;
      current.activeLocations.add(row.locationCode);
      map.set(row.skuId, current);
    }

    return Array.from(map.values()).map((item) => ({
      skuId: item.skuId,
      skuCode: item.skuCode,
      productName: skuMap.get(item.skuId)?.productName ?? "-",
      totalQty: item.totalQty,
      activeLocations: item.activeLocations.size,
      updatedAt: this.nowString()
    }));
  }

  async getSkuStocks(skuId: string): Promise<StockByLocationItem[]> {
    await this.getSkuByIdOrThrow(skuId);
    const rows = await db
      .select({
        skuId: skus.id,
        skuCode: skus.skuCode,
        locationCode: locations.locationCode,
        warehouseCode: warehouses.code,
        qty: skuLocationStocks.qty
      })
      .from(skuLocationStocks)
      .innerJoin(skus, eq(skuLocationStocks.skuId, skus.id))
      .innerJoin(locations, eq(skuLocationStocks.locationId, locations.id))
      .innerJoin(warehouses, eq(locations.warehouseId, warehouses.id))
      .where(eq(skuLocationStocks.skuId, skuId))
      .orderBy(asc(locations.locationCode));

    return rows.map((row) => ({
      skuId: row.skuId,
      skuCode: row.skuCode,
      locationCode: row.locationCode,
      warehouseCode: row.warehouseCode,
      qty: row.qty,
      status: this.stockStatus(row.qty)
    }));
  }

  async createInbound(payload: InboundPayload, actor: Actor, ip: string): Promise<{ transactionCode: string }> {
    if (!payload.skuId || !payload.locationId || !Number.isFinite(payload.qty) || payload.qty < 1) {
      throw new BadRequestException("Inbound payload tidak valid.");
    }

    const sku = await this.getSkuByIdOrThrow(payload.skuId);
    const location = await this.getLocationByIdOrThrow(payload.locationId);
    if (location.status !== "ACTIVE") {
      throw new ConflictException("Lokasi tujuan tidak aktif.");
    }

    const transactionCode = this.txCode("IN");
    await db.transaction(async (tx) => {
      await this.adjustStockByIds(tx, sku.id, location.id, payload.qty);
      const inserted = await tx
        .insert(inventoryTransactions)
        .values({
          transactionCode,
          type: "INBOUND",
          status: "POSTED",
          note: payload.note,
          createdByUserId: this.actorUserId(actor.role),
          createdAt: new Date()
        })
        .returning({ id: inventoryTransactions.id });

      await tx.insert(inventoryTransactionLines).values({
        transactionId: inserted[0].id,
        skuId: sku.id,
        destinationLocationId: location.id,
        qty: payload.qty,
        createdAt: new Date()
      });
    });

    await this.recordAudit("Inventory Inbound", `Create inbound ${transactionCode}`, actor, ip);
    return { transactionCode };
  }

  async createOutbound(payload: OutboundPayload, actor: Actor, ip: string): Promise<{ transactionCode: string }> {
    if (!payload.lines?.length) {
      throw new BadRequestException("Outbound lines wajib diisi.");
    }

    const skuIds = [...new Set(payload.lines.map((line) => line.skuId))];
    const sourceCodes = [...new Set(payload.lines.map((line) => line.sourceLocationCode))];
    const skuRows = await db.select({ id: skus.id, skuCode: skus.skuCode }).from(skus).where(inArray(skus.id, skuIds));
    const locationRows = await db
      .select({ id: locations.id, locationCode: locations.locationCode, status: locations.status })
      .from(locations)
      .where(inArray(locations.locationCode, sourceCodes));
    const skuMap = new Map(skuRows.map((row) => [row.id, row]));
    const locationMap = new Map(locationRows.map((row) => [row.locationCode, row]));

    for (const line of payload.lines) {
      if (!line.skuId || !line.sourceLocationCode || !Number.isFinite(line.qty) || line.qty < 1) {
        throw new BadRequestException("Line outbound tidak valid.");
      }
      const sku = skuMap.get(line.skuId);
      const location = locationMap.get(line.sourceLocationCode);
      if (!sku || !location) {
        throw new NotFoundException("SKU atau lokasi outbound tidak ditemukan.");
      }
      if (location.status !== "ACTIVE") {
        throw new ConflictException(`Lokasi ${line.sourceLocationCode} tidak aktif.`);
      }
    }

    const transactionCode = this.txCode("OUT");
    await db.transaction(async (tx) => {
      for (const line of payload.lines) {
        const location = locationMap.get(line.sourceLocationCode)!;
        await this.adjustStockByIds(tx, line.skuId, location.id, -line.qty);
      }

      const txRow = await tx
        .insert(inventoryTransactions)
        .values({
          transactionCode,
          type: "OUTBOUND",
          status: "POSTED",
          note: payload.note,
          createdByUserId: this.actorUserId(actor.role),
          createdAt: new Date()
        })
        .returning({ id: inventoryTransactions.id });

      for (const line of payload.lines) {
        const location = locationMap.get(line.sourceLocationCode)!;
        await tx.insert(inventoryTransactionLines).values({
          transactionId: txRow[0].id,
          skuId: line.skuId,
          sourceLocationId: location.id,
          qty: line.qty,
          createdAt: new Date()
        });

        await tx.insert(pickingListItems).values({
          outboundTransactionId: txRow[0].id,
          skuId: line.skuId,
          locationId: location.id,
          qty: line.qty,
          status: "OPEN",
          createdAt: new Date()
        });
      }
    });

    await this.recordAudit("Inventory Outbound", `Post outbound ${transactionCode}`, actor, ip);
    return { transactionCode };
  }

  async createTransfer(payload: TransferPayload, actor: Actor, ip: string): Promise<{ transactionCode: string }> {
    if (!payload.skuId || !payload.sourceLocationCode || !payload.destinationLocationCode || !Number.isFinite(payload.qty) || payload.qty < 1) {
      throw new BadRequestException("Transfer payload tidak valid.");
    }
    if (payload.sourceLocationCode === payload.destinationLocationCode) {
      throw new BadRequestException("Source dan destination tidak boleh sama.");
    }

    const sku = await this.getSkuByIdOrThrow(payload.skuId);
    const source = await this.getLocationByCodeOrThrow(payload.sourceLocationCode);
    const destination = await this.getLocationByCodeOrThrow(payload.destinationLocationCode);
    if (source.status !== "ACTIVE" || destination.status !== "ACTIVE") {
      throw new ConflictException("Source/destination harus lokasi aktif.");
    }

    const transactionCode = this.txCode("TRF");
    await db.transaction(async (tx) => {
      await this.adjustStockByIds(tx, sku.id, source.id, -payload.qty);
      await this.adjustStockByIds(tx, sku.id, destination.id, payload.qty);
      const txRow = await tx
        .insert(inventoryTransactions)
        .values({
          transactionCode,
          type: "TRANSFER",
          status: "POSTED",
          note: payload.note,
          createdByUserId: this.actorUserId(actor.role),
          createdAt: new Date()
        })
        .returning({ id: inventoryTransactions.id });

      await tx.insert(inventoryTransactionLines).values({
        transactionId: txRow[0].id,
        skuId: sku.id,
        sourceLocationId: source.id,
        destinationLocationId: destination.id,
        qty: payload.qty,
        createdAt: new Date()
      });
    });

    await this.recordAudit("Inventory Transfer", `Post transfer ${transactionCode}`, actor, ip);
    return { transactionCode };
  }

  async createAdjustmentRequest(payload: AdjustmentRequestPayload, actor: Actor, ip: string): Promise<AdjustmentRequestItem> {
    if (!payload.skuCode || !payload.locationCode || !Number.isFinite(payload.requestedQty) || payload.requestedQty === 0 || !payload.reason?.trim()) {
      throw new BadRequestException("Payload adjustment tidak valid.");
    }

    const sku = await this.getSkuByCodeOrThrow(payload.skuCode);
    const location = await this.getLocationByCodeOrThrow(payload.locationCode);
    const code = this.txCode("ADJ");

    const inserted = await db
      .insert(adjustmentApprovals)
      .values({
        sourceType: "ADJUSTMENT",
        sourceCode: code,
        skuId: sku.id,
        locationId: location.id,
        requestedQty: payload.requestedQty,
        discrepancy: payload.requestedQty,
        reason: payload.reason.trim(),
        status: "PENDING",
        requestedByUserId: this.actorUserId(actor.role),
        submittedAt: new Date()
      })
      .returning({ id: adjustmentApprovals.id, submittedAt: adjustmentApprovals.submittedAt });

    await this.recordAudit("Adjustment", `Create adjustment request ${code}`, actor, ip);
    return {
      id: inserted[0].id,
      skuCode: payload.skuCode,
      locationCode: payload.locationCode,
      requestedQty: payload.requestedQty,
      reason: payload.reason.trim(),
      status: "PENDING",
      submittedAt: this.formatTimestamp(inserted[0].submittedAt)
    };
  }

  async listAdjustmentRequests(): Promise<AdjustmentRequestItem[]> {
    const rows = await db
      .select({
        id: adjustmentApprovals.id,
        skuCode: skus.skuCode,
        locationCode: locations.locationCode,
        requestedQty: adjustmentApprovals.requestedQty,
        reason: adjustmentApprovals.reason,
        status: adjustmentApprovals.status,
        submittedAt: adjustmentApprovals.submittedAt
      })
      .from(adjustmentApprovals)
      .innerJoin(skus, eq(adjustmentApprovals.skuId, skus.id))
      .innerJoin(locations, eq(adjustmentApprovals.locationId, locations.id))
      .where(eq(adjustmentApprovals.sourceType, "ADJUSTMENT"))
      .orderBy(desc(adjustmentApprovals.submittedAt));

    return rows.map((row) => ({
      id: row.id,
      skuCode: row.skuCode,
      locationCode: row.locationCode,
      requestedQty: row.requestedQty ?? 0,
      reason: row.reason ?? "-",
      status: row.status,
      submittedAt: this.formatTimestamp(row.submittedAt)
    }));
  }

  async listTransactions(type?: string): Promise<InventoryTransactionItem[]> {
    const normalizedType = this.normalizeTransactionType(type);
    const txRows = normalizedType
      ? await db
          .select({
            id: inventoryTransactions.id,
            transactionCode: inventoryTransactions.transactionCode,
            type: inventoryTransactions.type,
            status: inventoryTransactions.status,
            createdByName: users.name,
            createdAt: inventoryTransactions.createdAt
          })
          .from(inventoryTransactions)
          .leftJoin(users, eq(inventoryTransactions.createdByUserId, users.id))
          .where(eq(inventoryTransactions.type, normalizedType))
          .orderBy(desc(inventoryTransactions.createdAt))
      : await db
          .select({
            id: inventoryTransactions.id,
            transactionCode: inventoryTransactions.transactionCode,
            type: inventoryTransactions.type,
            status: inventoryTransactions.status,
            createdByName: users.name,
            createdAt: inventoryTransactions.createdAt
          })
          .from(inventoryTransactions)
          .leftJoin(users, eq(inventoryTransactions.createdByUserId, users.id))
          .orderBy(desc(inventoryTransactions.createdAt));

    if (txRows.length === 0) {
      return [];
    }

    const txIds = txRows.map((row) => row.id);
    const lineRows = await db
      .select({
        id: inventoryTransactionLines.id,
        transactionId: inventoryTransactionLines.transactionId,
        skuId: inventoryTransactionLines.skuId,
        skuCode: skus.skuCode,
        sourceLocationId: inventoryTransactionLines.sourceLocationId,
        destinationLocationId: inventoryTransactionLines.destinationLocationId,
        qty: inventoryTransactionLines.qty
      })
      .from(inventoryTransactionLines)
      .innerJoin(skus, eq(inventoryTransactionLines.skuId, skus.id))
      .where(inArray(inventoryTransactionLines.transactionId, txIds));

    const locationIds = [
      ...new Set(
        lineRows
          .flatMap((line) => [line.sourceLocationId, line.destinationLocationId])
          .filter((value): value is string => Boolean(value))
      )
    ];
    const locationRows =
      locationIds.length > 0
        ? await db.select({ id: locations.id, code: locations.locationCode }).from(locations).where(inArray(locations.id, locationIds))
        : [];

    const locationCodeMap = new Map(locationRows.map((row) => [row.id, row.code]));
    const linesByTransaction = new Map<string, InventoryTransactionLine[]>();

    for (const line of lineRows) {
      const mapped: InventoryTransactionLine = {
        id: line.id,
        skuId: line.skuId,
        skuCode: line.skuCode,
        sourceLocationCode: line.sourceLocationId ? locationCodeMap.get(line.sourceLocationId) : undefined,
        destinationLocationCode: line.destinationLocationId ? locationCodeMap.get(line.destinationLocationId) : undefined,
        qty: line.qty
      };
      const current = linesByTransaction.get(line.transactionId) ?? [];
      current.push(mapped);
      linesByTransaction.set(line.transactionId, current);
    }

    return txRows.map((row) => ({
      id: row.id,
      transactionCode: row.transactionCode,
      type: row.type,
      status: row.status,
      createdBy: row.createdByName ?? "System",
      createdAt: this.formatTimestamp(row.createdAt),
      lines: linesByTransaction.get(row.id) ?? []
    }));
  }

  async getTransactionById(id: string, role: Role): Promise<InventoryTransactionItem> {
    const all = await this.listTransactions();
    const found = all.find((item) => item.id === id);
    if (!found) {
      throw new NotFoundException("Transaction tidak ditemukan.");
    }

    const canViewAll = await this.hasPermissionForRole(role, "inventory_transactions:view");
    if (canViewAll) {
      return found;
    }

    if (found.type === "INBOUND" && (await this.hasPermissionForRole(role, "history:inbound:view"))) {
      return found;
    }

    if (found.type === "OUTBOUND" && (await this.hasPermissionForRole(role, "history:outbound:view"))) {
      return found;
    }

    throw new ForbiddenException({
      message: "Role ini tidak memiliki akses ke transaksi tersebut.",
      code: "FORBIDDEN_TRANSACTIONS_SCOPE"
    });

  }

  async listPickingList(): Promise<PickingListItem[]> {
    const rows = await db
      .select({
        id: pickingListItems.id,
        outboundCode: inventoryTransactions.transactionCode,
        skuCode: skus.skuCode,
        locationCode: locations.locationCode,
        qty: pickingListItems.qty,
        status: pickingListItems.status
      })
      .from(pickingListItems)
      .innerJoin(inventoryTransactions, eq(pickingListItems.outboundTransactionId, inventoryTransactions.id))
      .innerJoin(skus, eq(pickingListItems.skuId, skus.id))
      .innerJoin(locations, eq(pickingListItems.locationId, locations.id))
      .orderBy(desc(pickingListItems.createdAt));

    return rows.map((row) => ({
      id: row.id,
      outboundCode: row.outboundCode,
      skuCode: row.skuCode,
      locationCode: row.locationCode,
      qty: row.qty,
      status: row.status
    }));
  }

  async createStockOpname(actor: Actor, ip: string): Promise<StockOpnameSession> {
    const stockRows = await db
      .select({
        skuId: skus.id,
        locationId: locations.id,
        qty: skuLocationStocks.qty
      })
      .from(skuLocationStocks)
      .innerJoin(skus, eq(skuLocationStocks.skuId, skus.id))
      .innerJoin(locations, eq(skuLocationStocks.locationId, locations.id));

    const code = `SO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const inserted = await db
      .insert(stockOpnameSessions)
      .values({
        code,
        status: "DRAFT",
        createdByUserId: this.actorUserId(actor.role),
        createdAt: new Date()
      })
      .returning({ id: stockOpnameSessions.id });

    if (stockRows.length > 0) {
      await db.insert(stockOpnameLines).values(
        stockRows.map((row) => ({
          sessionId: inserted[0].id,
          skuId: row.skuId,
          locationId: row.locationId,
          systemQty: row.qty,
          countedQty: row.qty,
          difference: 0,
          requiresApproval: false,
          reconciled: false,
          createdAt: new Date()
        }))
      );
    }

    await this.recordAudit("Stock Opname", `Create session ${code}`, actor, ip);
    return this.getStockOpnameSession(inserted[0].id);
  }

  async listStockOpnameSessions(): Promise<StockOpnameSession[]> {
    return this.fetchStockOpnameSessions();
  }

  async getStockOpnameSession(id: string): Promise<StockOpnameSession> {
    const rows = await this.fetchStockOpnameSessions([id]);
    if (!rows[0]) {
      throw new NotFoundException("Session stock opname tidak ditemukan.");
    }
    return rows[0];
  }

  async upsertStockOpnameLines(
    id: string,
    lines: Array<{ skuCode: string; locationCode: string; countedQty: number }>
  ): Promise<StockOpnameSession> {
    const session = await this.getStockOpnameSession(id);
    if (session.status === "CLOSED") {
      throw new ConflictException("Session sudah ditutup.");
    }

    for (const input of lines) {
      const sku = await this.getSkuByCodeOrThrow(input.skuCode);
      const location = await this.getLocationByCodeOrThrow(input.locationCode);
      const systemQty = await this.getStockQtyByIds(sku.id, location.id);
      const difference = input.countedQty - systemQty;

      await db
        .insert(stockOpnameLines)
        .values({
          sessionId: id,
          skuId: sku.id,
          locationId: location.id,
          systemQty,
          countedQty: input.countedQty,
          difference,
          requiresApproval: Math.abs(difference) > DISCREPANCY_APPROVAL_THRESHOLD,
          reconciled: false,
          createdAt: new Date()
        })
        .onConflictDoUpdate({
          target: [stockOpnameLines.sessionId, stockOpnameLines.skuId, stockOpnameLines.locationId],
          set: {
            systemQty,
            countedQty: input.countedQty,
            difference,
            requiresApproval: Math.abs(difference) > DISCREPANCY_APPROVAL_THRESHOLD,
            reconciled: false
          }
        });
    }

    return this.getStockOpnameSession(id);
  }

  async submitStockOpname(id: string, actor: Actor, ip: string): Promise<{ status: string }> {
    const session = await this.getStockOpnameSession(id);
    if (session.status === "CLOSED") {
      throw new ConflictException("Session sudah ditutup.");
    }

    await db.transaction(async (tx) => {
      await tx.update(stockOpnameSessions).set({ status: "SUBMITTED", submittedAt: new Date() }).where(eq(stockOpnameSessions.id, id));

      const lineRows = await tx
        .select({
          id: stockOpnameLines.id,
          skuId: stockOpnameLines.skuId,
          locationId: stockOpnameLines.locationId,
          skuCode: skus.skuCode,
          locationCode: locations.locationCode,
          difference: stockOpnameLines.difference,
          requiresApproval: stockOpnameLines.requiresApproval
        })
        .from(stockOpnameLines)
        .innerJoin(skus, eq(stockOpnameLines.skuId, skus.id))
        .innerJoin(locations, eq(stockOpnameLines.locationId, locations.id))
        .where(eq(stockOpnameLines.sessionId, id));

      for (const line of lineRows) {
        if (line.difference === 0) {
          await tx.update(stockOpnameLines).set({ reconciled: true }).where(eq(stockOpnameLines.id, line.id));
          continue;
        }

        if (line.requiresApproval) {
          const existing = await tx
            .select({ id: adjustmentApprovals.id })
            .from(adjustmentApprovals)
            .where(and(eq(adjustmentApprovals.sourceType, "STOCK_OPNAME"), eq(adjustmentApprovals.stockOpnameLineId, line.id)))
            .limit(1);
          if (existing.length === 0) {
            await tx.insert(adjustmentApprovals).values({
              sourceType: "STOCK_OPNAME",
              sourceCode: session.code,
              stockOpnameSessionId: id,
              stockOpnameLineId: line.id,
              skuId: line.skuId,
              locationId: line.locationId,
              requestedQty: line.difference,
              discrepancy: line.difference,
              status: "PENDING",
              requestedByUserId: this.actorUserId(actor.role),
              submittedAt: new Date()
            });
          }
        } else {
          await this.reconcileLine(tx, {
            lineId: line.id,
            skuId: line.skuId,
            skuCode: line.skuCode,
            locationId: line.locationId,
            locationCode: line.locationCode,
            difference: line.difference,
            actor,
            sourceCode: session.code,
            transactionType: "RECONCILIATION",
            codePrefix: "REC"
          });
        }
      }
    });

    await this.recordAudit("Stock Opname", `Submit session ${session.code}`, actor, ip);
    return { status: "SUBMITTED" };
  }

  async closeStockOpname(id: string, actor: Actor, ip: string): Promise<{ status: string }> {
    const session = await this.getStockOpnameSession(id);
    const pending = await db
      .select({ count: sql<number>`count(*)` })
      .from(adjustmentApprovals)
      .where(and(eq(adjustmentApprovals.sourceType, "STOCK_OPNAME"), eq(adjustmentApprovals.stockOpnameSessionId, id), eq(adjustmentApprovals.status, "PENDING")));
    if (this.asNumber(pending[0]?.count) > 0) {
      throw new ConflictException("Masih ada approval pending untuk session ini.");
    }

    await db.transaction(async (tx) => {
      const lines = await tx
        .select({
          id: stockOpnameLines.id,
          skuId: stockOpnameLines.skuId,
          locationId: stockOpnameLines.locationId,
          skuCode: skus.skuCode,
          locationCode: locations.locationCode,
          difference: stockOpnameLines.difference,
          requiresApproval: stockOpnameLines.requiresApproval,
          reconciled: stockOpnameLines.reconciled
        })
        .from(stockOpnameLines)
        .innerJoin(skus, eq(stockOpnameLines.skuId, skus.id))
        .innerJoin(locations, eq(stockOpnameLines.locationId, locations.id))
        .where(eq(stockOpnameLines.sessionId, id));

      for (const line of lines) {
        if (line.difference === 0 || line.reconciled) {
          continue;
        }
        if (line.requiresApproval) {
          const approved = await tx
            .select({ id: adjustmentApprovals.id })
            .from(adjustmentApprovals)
            .where(and(eq(adjustmentApprovals.sourceType, "STOCK_OPNAME"), eq(adjustmentApprovals.stockOpnameLineId, line.id), eq(adjustmentApprovals.status, "APPROVED")))
            .limit(1);
          if (approved.length === 0) {
            continue;
          }
        }

        await this.reconcileLine(tx, {
          lineId: line.id,
          skuId: line.skuId,
          skuCode: line.skuCode,
          locationId: line.locationId,
          locationCode: line.locationCode,
          difference: line.difference,
          actor,
          sourceCode: session.code,
          transactionType: "RECONCILIATION",
          codePrefix: "REC"
        });
      }

      await tx.update(stockOpnameSessions).set({ status: "CLOSED", closedAt: new Date() }).where(eq(stockOpnameSessions.id, id));
    });

    await this.recordAudit("Stock Opname", `Close session ${session.code}`, actor, ip);
    return { status: "CLOSED" };
  }

  async listStockOpnameDiscrepancies(id: string): Promise<StockOpnameLine[]> {
    const session = await this.getStockOpnameSession(id);
    return session.lines.filter((line) => line.difference !== 0);
  }

  async listApprovals(options?: { offset?: number; limit?: number }): Promise<ApprovalItem[]> {
    const { offset, limit } = this.normalizePagination(options);
    const rows = await db
      .select({
        id: adjustmentApprovals.id,
        sourceType: adjustmentApprovals.sourceType,
        sourceCode: adjustmentApprovals.sourceCode,
        skuCode: skus.skuCode,
        locationCode: locations.locationCode,
        discrepancy: adjustmentApprovals.discrepancy,
        requestedBy: users.name,
        submittedAt: adjustmentApprovals.submittedAt,
        status: adjustmentApprovals.status,
        sessionId: adjustmentApprovals.stockOpnameSessionId,
        lineId: adjustmentApprovals.stockOpnameLineId
      })
      .from(adjustmentApprovals)
      .leftJoin(skus, eq(adjustmentApprovals.skuId, skus.id))
      .leftJoin(locations, eq(adjustmentApprovals.locationId, locations.id))
      .leftJoin(users, eq(adjustmentApprovals.requestedByUserId, users.id))
      .orderBy(desc(adjustmentApprovals.submittedAt))
      .offset(offset)
      .limit(limit);

    return rows.map((row) => ({
      id: row.id,
      sourceType: row.sourceType,
      sourceCode: row.sourceCode,
      skuCode: row.skuCode ?? "-",
      locationCode: row.locationCode ?? "-",
      discrepancy: row.discrepancy,
      requestedBy: row.requestedBy ?? "-",
      submittedAt: this.formatTimestamp(row.submittedAt),
      status: row.status,
      sessionId: row.sessionId ?? undefined,
      lineKey: row.lineId ?? undefined,
      adjustmentRequestId: row.sourceType === "ADJUSTMENT" ? row.id : undefined
    }));
  }

  async getApprovalById(id: string): Promise<ApprovalItem> {
    const approvals = await this.listApprovals();
    const found = approvals.find((item) => item.id === id);
    if (!found) {
      throw new NotFoundException("Approval tidak ditemukan.");
    }
    return found;
  }

  async approve(id: string, actor: Actor, ip: string): Promise<{ status: string }> {
    const approval = await this.getApprovalRecordOrThrow(id);
    if (approval.status !== "PENDING") {
      return { status: approval.status };
    }

    await db.transaction(async (tx) => {
      let linkedTransactionId: string | null = null;

      if (approval.sourceType === "STOCK_OPNAME") {
        if (!approval.stockOpnameLineId || !approval.skuId || !approval.locationId) {
          throw new BadRequestException("Approval stock opname tidak lengkap.");
        }

        const line = await tx
          .select({
            difference: stockOpnameLines.difference,
            skuCode: skus.skuCode,
            locationCode: locations.locationCode
          })
          .from(stockOpnameLines)
          .innerJoin(skus, eq(stockOpnameLines.skuId, skus.id))
          .innerJoin(locations, eq(stockOpnameLines.locationId, locations.id))
          .where(eq(stockOpnameLines.id, approval.stockOpnameLineId))
          .limit(1);

        if (line.length === 0) {
          throw new NotFoundException("Line stock opname tidak ditemukan.");
        }

        const rec = await this.reconcileLine(tx, {
          lineId: approval.stockOpnameLineId,
          skuId: approval.skuId,
          skuCode: line[0].skuCode,
          locationId: approval.locationId,
          locationCode: line[0].locationCode,
          difference: line[0].difference,
          actor,
          sourceCode: approval.sourceCode,
          transactionType: "RECONCILIATION",
          codePrefix: "REC"
        });
        linkedTransactionId = rec.transactionId;
      }

      if (approval.sourceType === "ADJUSTMENT") {
        if (!approval.skuId || !approval.locationId || approval.requestedQty === null) {
          throw new BadRequestException("Approval adjustment tidak lengkap.");
        }

        const sku = await tx.select({ skuCode: skus.skuCode }).from(skus).where(eq(skus.id, approval.skuId)).limit(1);
        const location = await tx.select({ locationCode: locations.locationCode }).from(locations).where(eq(locations.id, approval.locationId)).limit(1);
        if (sku.length === 0 || location.length === 0) {
          throw new NotFoundException("SKU/lokasi adjustment tidak ditemukan.");
        }

        const rec = await this.reconcileLine(tx, {
          skuId: approval.skuId,
          skuCode: sku[0].skuCode,
          locationId: approval.locationId,
          locationCode: location[0].locationCode,
          difference: approval.requestedQty,
          actor,
          sourceCode: approval.sourceCode,
          transactionType: "ADJUSTMENT",
          codePrefix: "ADJ"
        });
        linkedTransactionId = rec.transactionId;
      }

      await tx
        .update(adjustmentApprovals)
        .set({
          status: "APPROVED",
          reviewedByUserId: this.actorUserId(actor.role),
          reviewedAt: new Date(),
          transactionId: linkedTransactionId
        })
        .where(eq(adjustmentApprovals.id, id));
    });

    await this.recordAudit("Approval", `Approve ${id}`, actor, ip);
    return { status: "APPROVED" };
  }

  async reject(id: string, actor: Actor, ip: string): Promise<{ status: string }> {
    const approval = await this.getApprovalRecordOrThrow(id);
    if (approval.status !== "PENDING") {
      return { status: approval.status };
    }

    await db
      .update(adjustmentApprovals)
      .set({
        status: "REJECTED",
        reviewedByUserId: this.actorUserId(actor.role),
        reviewedAt: new Date()
      })
      .where(eq(adjustmentApprovals.id, id));

    await this.recordAudit("Approval", `Reject ${id}`, actor, ip);
    return { status: "REJECTED" };
  }

  async dashboardSummary(role: Role): Promise<DashboardMetric[]> {
    const [skuCount] = await db.select({ count: sql<number>`count(*)` }).from(skus);
    const [stockTotal] = await db.select({ total: sql<number>`coalesce(sum(${skuLocationStocks.qty}), 0)` }).from(skuLocationStocks);
    const [pendingApprovals] = await db.select({ count: sql<number>`count(*)` }).from(adjustmentApprovals).where(eq(adjustmentApprovals.status, "PENDING"));
    const [openPicking] = await db.select({ count: sql<number>`count(*)` }).from(pickingListItems).where(eq(pickingListItems.status, "OPEN"));

    const totalSkus = this.asNumber(skuCount?.count);
    const totalStock = this.asNumber(stockTotal?.total);
    const approvalCount = this.asNumber(pendingApprovals?.count);
    const pickingCount = this.asNumber(openPicking?.count);

    if (role === "SUPER_ADMIN") {
      return [
        { key: "total_sku", label: "Total SKU Aktif", value: `${totalSkus}`, delta: "+0%", tone: "neutral" },
        { key: "total_stock", label: "Total Unit Stok", value: `${totalStock}`, delta: "snapshot", tone: "good" },
        { key: "approvals", label: "Approval Pending", value: `${approvalCount}`, delta: "butuh review", tone: approvalCount > 0 ? "warn" : "neutral" },
        { key: "picking_open", label: "Picking Open", value: `${pickingCount}`, delta: "operasional", tone: "neutral" }
      ];
    }

    if (role === "PRODUKSI") {
      const [inboundCount] = await db.select({ count: sql<number>`count(*)` }).from(inventoryTransactions).where(eq(inventoryTransactions.type, "INBOUND"));
      return [
        { key: "inbound", label: "Inbound Posted", value: `${this.asNumber(inboundCount?.count)}`, delta: "riwayat", tone: "good" },
        { key: "sku", label: "SKU Tersedia", value: `${totalSkus}`, delta: "lookup", tone: "neutral" }
      ];
    }

    if (role === "GUDANG") {
      const [transferCount] = await db.select({ count: sql<number>`count(*)` }).from(inventoryTransactions).where(eq(inventoryTransactions.type, "TRANSFER"));
      return [
        { key: "transfer", label: "Transfer Posted", value: `${this.asNumber(transferCount?.count)}`, delta: "flow", tone: "good" },
        { key: "stock", label: "Total Unit", value: `${totalStock}`, delta: "snapshot", tone: "neutral" },
        { key: "discrepancy", label: "Discrepancy Besar", value: `${approvalCount}`, delta: "approval queue", tone: approvalCount > 0 ? "warn" : "neutral" }
      ];
    }

    const [outboundCount] = await db.select({ count: sql<number>`count(*)` }).from(inventoryTransactions).where(eq(inventoryTransactions.type, "OUTBOUND"));
    return [
      { key: "outbound", label: "Outbound Posted", value: `${this.asNumber(outboundCount?.count)}`, delta: "riwayat", tone: "good" },
      { key: "picking", label: "Picking Open", value: `${pickingCount}`, delta: "harus diproses", tone: pickingCount > 0 ? "warn" : "neutral" }
    ];
  }

  async dashboardFastMoving() {
    const rows = await db
      .select({
        skuCode: skus.skuCode,
        movedQty: sql<number>`coalesce(sum(${inventoryTransactionLines.qty}), 0)`
      })
      .from(inventoryTransactionLines)
      .innerJoin(skus, eq(inventoryTransactionLines.skuId, skus.id))
      .innerJoin(inventoryTransactions, eq(inventoryTransactionLines.transactionId, inventoryTransactions.id))
      .where(eq(inventoryTransactions.type, "OUTBOUND"))
      .groupBy(skus.skuCode)
      .orderBy(desc(sql`coalesce(sum(${inventoryTransactionLines.qty}), 0)`))
      .limit(5);

    return rows.map((row) => ({ skuCode: row.skuCode, movedQty: this.asNumber(row.movedQty) }));
  }

  async dashboardSlowMoving() {
    const fast = await this.dashboardFastMoving();
    const fastSet = new Set(fast.map((item) => item.skuCode));
    const allSkus = await db.select({ skuCode: skus.skuCode }).from(skus).orderBy(asc(skus.skuCode));
    return allSkus
      .filter((item) => !fastSet.has(item.skuCode))
      .slice(0, 5)
      .map((item) => ({ skuCode: item.skuCode, movedQty: 0 }));
  }

  async reportsInventoryMovement(): Promise<ReportItem[]> {
    const [countRow] = await db.select({ count: sql<number>`count(*)` }).from(inventoryTransactions);
    return [
      {
        id: this.id("rep"),
        reportType: "INVENTORY_MOVEMENT",
        generatedAt: this.nowString(),
        summary: `Total transaksi inventaris: ${this.asNumber(countRow?.count)}`
      }
    ];
  }

  async reportsStockDiscrepancies(): Promise<ReportItem[]> {
    const [pendingRow] = await db.select({ count: sql<number>`count(*)` }).from(adjustmentApprovals).where(eq(adjustmentApprovals.status, "PENDING"));
    return [
      {
        id: this.id("rep"),
        reportType: "STOCK_DISCREPANCY",
        generatedAt: this.nowString(),
        summary: `Discrepancy pending approval: ${this.asNumber(pendingRow?.count)}`
      }
    ];
  }

  async reportsLocationStocks(): Promise<ReportItem[]> {
    const [activeLocations] = await db.select({ count: sql<number>`count(*)` }).from(locations).where(eq(locations.status, "ACTIVE"));
    return [
      {
        id: this.id("rep"),
        reportType: "LOCATION_STOCKS",
        generatedAt: this.nowString(),
        summary: `Lokasi aktif: ${this.asNumber(activeLocations?.count)}`
      }
    ];
  }

  async listAuditLogs(options?: { offset?: number; limit?: number }): Promise<AuditLogItem[]> {
    const { offset, limit } = this.normalizePagination(options);
    const rows = await db
      .select({
        id: auditLogs.id,
        module: auditLogs.module,
        action: auditLogs.action,
        actorName: auditLogs.actorName,
        ip: auditLogs.ip,
        createdAt: auditLogs.createdAt
      })
      .from(auditLogs)
      .orderBy(desc(auditLogs.createdAt))
      .offset(offset)
      .limit(limit);

    return rows.map((row) => ({
      id: row.id,
      module: row.module,
      action: row.action,
      actor: row.actorName ?? "-",
      createdAt: this.formatTimestamp(row.createdAt),
      ip: row.ip ?? "-"
    }));
  }

  async getAuditLogById(id: string): Promise<AuditLogItem> {
    const rows = await db
      .select({
        id: auditLogs.id,
        module: auditLogs.module,
        action: auditLogs.action,
        actorName: auditLogs.actorName,
        ip: auditLogs.ip,
        createdAt: auditLogs.createdAt
      })
      .from(auditLogs)
      .where(eq(auditLogs.id, id))
      .limit(1);

    if (!rows[0]) {
      throw new NotFoundException("Audit log tidak ditemukan.");
    }

    return {
      id: rows[0].id,
      module: rows[0].module,
      action: rows[0].action,
      actor: rows[0].actorName ?? "-",
      createdAt: this.formatTimestamp(rows[0].createdAt),
      ip: rows[0].ip ?? "-"
    };
  }

  private async fetchStockOpnameSessions(sessionIds?: string[]): Promise<StockOpnameSession[]> {
    const sessionRows =
      sessionIds && sessionIds.length > 0
        ? await db
            .select({
              id: stockOpnameSessions.id,
              code: stockOpnameSessions.code,
              status: stockOpnameSessions.status,
              createdBy: users.name,
              createdAt: stockOpnameSessions.createdAt
            })
            .from(stockOpnameSessions)
            .leftJoin(users, eq(stockOpnameSessions.createdByUserId, users.id))
            .where(inArray(stockOpnameSessions.id, sessionIds))
            .orderBy(desc(stockOpnameSessions.createdAt))
        : await db
            .select({
              id: stockOpnameSessions.id,
              code: stockOpnameSessions.code,
              status: stockOpnameSessions.status,
              createdBy: users.name,
              createdAt: stockOpnameSessions.createdAt
            })
            .from(stockOpnameSessions)
            .leftJoin(users, eq(stockOpnameSessions.createdByUserId, users.id))
            .orderBy(desc(stockOpnameSessions.createdAt));

    if (sessionRows.length === 0) {
      return [];
    }

    const ids = sessionRows.map((row) => row.id);
    const lineRows = await db
      .select({
        sessionId: stockOpnameLines.sessionId,
        skuCode: skus.skuCode,
        locationCode: locations.locationCode,
        systemQty: stockOpnameLines.systemQty,
        countedQty: stockOpnameLines.countedQty,
        difference: stockOpnameLines.difference,
        requiresApproval: stockOpnameLines.requiresApproval,
        reconciled: stockOpnameLines.reconciled
      })
      .from(stockOpnameLines)
      .innerJoin(skus, eq(stockOpnameLines.skuId, skus.id))
      .innerJoin(locations, eq(stockOpnameLines.locationId, locations.id))
      .where(inArray(stockOpnameLines.sessionId, ids))
      .orderBy(asc(skus.skuCode), asc(locations.locationCode));

    const lineMap = new Map<string, StockOpnameLine[]>();
    for (const line of lineRows) {
      const mapped: StockOpnameLine = {
        skuCode: line.skuCode,
        locationCode: line.locationCode,
        systemQty: line.systemQty,
        countedQty: line.countedQty,
        difference: line.difference,
        requiresApproval: line.requiresApproval,
        reconciled: line.reconciled
      };
      const current = lineMap.get(line.sessionId) ?? [];
      current.push(mapped);
      lineMap.set(line.sessionId, current);
    }

    return sessionRows.map((row) => ({
      id: row.id,
      code: row.code,
      status: row.status,
      createdBy: row.createdBy ?? "-",
      createdAt: this.formatTimestamp(row.createdAt),
      lines: lineMap.get(row.id) ?? []
    }));
  }

  private async getVariantByIdOrThrow(id: string): Promise<ProductVariantItem> {
    const rows = await db
      .select({
        id: productVariants.id,
        productId: products.id,
        productName: products.name,
        variantName: productVariants.variantName,
        size: productVariants.size,
        color: productVariants.color,
        skuId: skus.id,
        skuCode: skus.skuCode,
        unit: skus.unit
      })
      .from(productVariants)
      .innerJoin(products, eq(productVariants.productId, products.id))
      .leftJoin(skus, eq(skus.variantId, productVariants.id))
      .where(eq(productVariants.id, id))
      .limit(1);

    if (!rows[0]) {
      throw new NotFoundException("Variant tidak ditemukan.");
    }

    return {
      id: rows[0].id,
      productId: rows[0].productId,
      productName: rows[0].productName,
      variantName: rows[0].variantName,
      size: rows[0].size,
      color: rows[0].color,
      skuId: rows[0].skuId,
      skuCode: rows[0].skuCode ?? "-",
      unit: rows[0].unit ?? "pcs"
    };
  }

  private async getLocationItemByIdOrThrow(id: string): Promise<LocationItem> {
    const rows = await db
      .select({
        id: locations.id,
        warehouseId: locations.warehouseId,
        warehouseCode: warehouses.code,
        locationCode: locations.locationCode,
        status: locations.status,
        capacity: locations.capacity
      })
      .from(locations)
      .innerJoin(warehouses, eq(locations.warehouseId, warehouses.id))
      .where(eq(locations.id, id))
      .limit(1);

    if (!rows[0]) {
      throw new NotFoundException("Lokasi tidak ditemukan.");
    }

    return {
      id: rows[0].id,
      warehouseId: rows[0].warehouseId,
      warehouseCode: rows[0].warehouseCode,
      locationCode: rows[0].locationCode,
      status: rows[0].status,
      capacity: rows[0].capacity
    };
  }

  private async getUserItemByIdOrThrow(id: string): Promise<UserItem> {
    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        roleCode: roles.code,
        status: users.status
      })
      .from(users)
      .leftJoin(roles, eq(users.defaultRoleId, roles.id))
      .where(eq(users.id, id))
      .limit(1);

    if (!rows[0]) {
      throw new NotFoundException("User tidak ditemukan.");
    }

    return {
      id: rows[0].id,
      name: rows[0].name,
      email: rows[0].email,
      role: this.coerceRole(rows[0].roleCode),
      status: rows[0].status
    };
  }

  private async getRoleIdOrThrow(code: Role): Promise<string> {
    const rows = await db.select({ id: roles.id }).from(roles).where(eq(roles.code, code)).limit(1);
    if (!rows[0]) {
      throw new NotFoundException(`Role ${code} tidak ditemukan.`);
    }
    return rows[0].id;
  }

  private async getApprovalRecordOrThrow(id: string) {
    const rows = await db
      .select({
        id: adjustmentApprovals.id,
        sourceType: adjustmentApprovals.sourceType,
        sourceCode: adjustmentApprovals.sourceCode,
        stockOpnameSessionId: adjustmentApprovals.stockOpnameSessionId,
        stockOpnameLineId: adjustmentApprovals.stockOpnameLineId,
        skuId: adjustmentApprovals.skuId,
        locationId: adjustmentApprovals.locationId,
        requestedQty: adjustmentApprovals.requestedQty,
        status: adjustmentApprovals.status
      })
      .from(adjustmentApprovals)
      .where(eq(adjustmentApprovals.id, id))
      .limit(1);

    if (!rows[0]) {
      throw new NotFoundException("Approval tidak ditemukan.");
    }
    return rows[0];
  }

  private async getSkuByIdOrThrow(id: string): Promise<ResolvedSku> {
    const rows = await db
      .select({
        id: skus.id,
        skuCode: skus.skuCode,
        productName: products.name,
        variantName: productVariants.variantName
      })
      .from(skus)
      .innerJoin(productVariants, eq(skus.variantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(skus.id, id))
      .limit(1);

    if (!rows[0]) {
      throw new NotFoundException(`SKU ${id} tidak ditemukan.`);
    }
    return rows[0];
  }

  private async getSkuByCodeOrThrow(code: string): Promise<ResolvedSku> {
    const rows = await db
      .select({
        id: skus.id,
        skuCode: skus.skuCode,
        productName: products.name,
        variantName: productVariants.variantName
      })
      .from(skus)
      .innerJoin(productVariants, eq(skus.variantId, productVariants.id))
      .innerJoin(products, eq(productVariants.productId, products.id))
      .where(eq(skus.skuCode, code))
      .limit(1);

    if (!rows[0]) {
      throw new NotFoundException(`SKU ${code} tidak ditemukan.`);
    }
    return rows[0];
  }

  private async getLocationByIdOrThrow(id: string): Promise<ResolvedLocation> {
    const rows = await db
      .select({
        id: locations.id,
        warehouseId: locations.warehouseId,
        warehouseCode: warehouses.code,
        locationCode: locations.locationCode,
        status: locations.status
      })
      .from(locations)
      .innerJoin(warehouses, eq(locations.warehouseId, warehouses.id))
      .where(eq(locations.id, id))
      .limit(1);

    if (!rows[0]) {
      throw new NotFoundException(`Location ${id} tidak ditemukan.`);
    }
    return rows[0];
  }

  private async getLocationByCodeOrThrow(code: string): Promise<ResolvedLocation> {
    const rows = await db
      .select({
        id: locations.id,
        warehouseId: locations.warehouseId,
        warehouseCode: warehouses.code,
        locationCode: locations.locationCode,
        status: locations.status
      })
      .from(locations)
      .innerJoin(warehouses, eq(locations.warehouseId, warehouses.id))
      .where(eq(locations.locationCode, code))
      .limit(1);

    if (!rows[0]) {
      throw new NotFoundException(`Location ${code} tidak ditemukan.`);
    }
    return rows[0];
  }

  private async getStockQtyByIds(skuId: string, locationId: string): Promise<number> {
    const rows = await db
      .select({ qty: skuLocationStocks.qty })
      .from(skuLocationStocks)
      .where(and(eq(skuLocationStocks.skuId, skuId), eq(skuLocationStocks.locationId, locationId)))
      .limit(1);
    return rows[0]?.qty ?? 0;
  }

  private async adjustStockByIds(tx: any, skuId: string, locationId: string, deltaQty: number): Promise<void> {
    if (!Number.isInteger(deltaQty) || deltaQty === 0) {
      return;
    }

    if (deltaQty > 0) {
      await tx
        .insert(skuLocationStocks)
        .values({
          skuId,
          locationId,
          qty: deltaQty,
          updatedAt: new Date()
        })
        .onConflictDoUpdate({
          target: [skuLocationStocks.skuId, skuLocationStocks.locationId],
          set: {
            qty: sql`${skuLocationStocks.qty} + ${deltaQty}`,
            updatedAt: new Date()
          }
        });
      return;
    }

    const updated = await tx
      .update(skuLocationStocks)
      .set({
        qty: sql`${skuLocationStocks.qty} + ${deltaQty}`,
        updatedAt: new Date()
      })
      .where(
        and(
          eq(skuLocationStocks.skuId, skuId),
          eq(skuLocationStocks.locationId, locationId),
          sql`${skuLocationStocks.qty} + ${deltaQty} >= 0`
        )
      )
      .returning({ qty: skuLocationStocks.qty });

    if (updated.length === 0) {
      throw new ConflictException("Stok source tidak cukup.");
    }
  }

  private async reconcileLine(
    tx: any,
    params: {
      lineId?: string;
      skuId: string;
      skuCode: string;
      locationId: string;
      locationCode: string;
      difference: number;
      actor: Actor;
      sourceCode: string;
      transactionType: "RECONCILIATION" | "ADJUSTMENT";
      codePrefix: "REC" | "ADJ";
    }
  ): Promise<{ transactionId: string }> {
    if (params.difference === 0) {
      if (params.lineId) {
        await tx.update(stockOpnameLines).set({ reconciled: true }).where(eq(stockOpnameLines.id, params.lineId));
      }
      return { transactionId: `${params.codePrefix}-NOOP` };
    }

    await this.adjustStockByIds(tx, params.skuId, params.locationId, params.difference);
    if (params.lineId) {
      await tx.update(stockOpnameLines).set({ reconciled: true }).where(eq(stockOpnameLines.id, params.lineId));
    }

    const txCode = this.txCode(params.codePrefix);
    const inserted = await tx
      .insert(inventoryTransactions)
      .values({
        transactionCode: txCode,
        type: params.transactionType,
        status: "POSTED",
        note: `${params.sourceCode} ${params.skuCode} ${params.locationCode}`,
        createdByUserId: this.actorUserId(params.actor.role),
        createdAt: new Date()
      })
      .returning({ id: inventoryTransactions.id });

    await tx.insert(inventoryTransactionLines).values({
      transactionId: inserted[0].id,
      skuId: params.skuId,
      sourceLocationId: params.difference < 0 ? params.locationId : null,
      destinationLocationId: params.difference > 0 ? params.locationId : null,
      qty: Math.abs(params.difference),
      createdAt: new Date()
    });

    return { transactionId: inserted[0].id };
  }

  private async recordAudit(module: string, action: string, actor: Actor, ip: string): Promise<void> {
    await db.insert(auditLogs).values({
      module,
      action,
      actorUserId: this.actorUserId(actor.role),
      actorName: actor.name,
      ip,
      createdAt: new Date()
    });
  }

  private actorUserId(role: Role): string | null {
    return this.roleUserCache.get(role)?.id ?? null;
  }

  private issueSession(actor: Actor): string {
    const token = randomUUID();
    const ttl = Number.isFinite(this.sessionTtlMs) && this.sessionTtlMs > 0 ? this.sessionTtlMs : 28_800_000;
    this.sessions.set(token, {
      actor,
      expiresAt: Date.now() + ttl
    });
    return token;
  }

  private resolveSessionOrThrow(token: string): Actor {
    const session = this.sessions.get(token);
    if (!session) {
      throw new UnauthorizedException({
        message: "Sesi tidak valid atau sudah berakhir.",
        code: "UNAUTHORIZED"
      });
    }
    if (session.expiresAt <= Date.now()) {
      this.sessions.delete(token);
      throw new UnauthorizedException({
        message: "Sesi tidak valid atau sudah berakhir.",
        code: "UNAUTHORIZED"
      });
    }
    return session.actor;
  }

  private normalizeTransactionType(type?: string) {
    if (!type) {
      return undefined;
    }
    const normalized = type.toUpperCase();
    if (normalized === "INBOUND" || normalized === "OUTBOUND" || normalized === "TRANSFER" || normalized === "ADJUSTMENT" || normalized === "RECONCILIATION") {
      return normalized;
    }
    return undefined;
  }

  private normalizePagination(options?: { offset?: number; limit?: number }): { offset: number; limit: number } {
    const rawOffset = options?.offset;
    const rawLimit = options?.limit;
    const offset = typeof rawOffset === "number" && Number.isFinite(rawOffset) && rawOffset >= 0 ? Math.floor(rawOffset) : 0;
    const limitBase = typeof rawLimit === "number" && Number.isFinite(rawLimit) ? Math.floor(rawLimit) : 100;
    const limit = Math.max(1, Math.min(200, limitBase));
    return { offset, limit };
  }

  private stockStatus(qty: number): "READY" | "LOW" | "CRITICAL" {
    if (qty >= 100) {
      return "READY";
    }
    if (qty >= 40) {
      return "LOW";
    }
    return "CRITICAL";
  }

  private coerceRole(value: string | null): Role {
    if (value === "SUPER_ADMIN" || value === "PRODUKSI" || value === "GUDANG" || value === "DISTRIBUSI") {
      return value;
    }
    return "SUPER_ADMIN";
  }

  private formatTimestamp(value: Date | string | null | undefined): string {
    if (!value) {
      return this.nowString();
    }
    const date = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(date.getTime())) {
      return this.nowString();
    }
    return date.toISOString().replace("T", " ").slice(0, 16);
  }

  private nowString(): string {
    return new Date().toISOString().replace("T", " ").slice(0, 16);
  }

  private id(prefix: string): string {
    return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
  }

  private txCode(prefix: string): string {
    return `${prefix}-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
  }

  private asNumber(value: unknown): number {
    const parsed = Number(value ?? 0);
    return Number.isNaN(parsed) ? 0 : parsed;
  }

  private isUniqueViolation(error: unknown): boolean {
    const code = (error as { code?: string } | undefined)?.code;
    return code === "23505";
  }

  private isForeignKeyViolation(error: unknown): boolean {
    const code = (error as { code?: string } | undefined)?.code;
    return code === "23503";
  }

  private async refreshRoleUserCache(): Promise<void> {
    const rows = await db
      .select({
        id: users.id,
        name: users.name,
        email: users.email,
        roleCode: roles.code
      })
      .from(users)
      .leftJoin(roles, eq(users.defaultRoleId, roles.id));

    this.roleUserCache.clear();
    for (const row of rows) {
      const role = this.coerceRole(row.roleCode);
      if (!this.roleUserCache.has(role)) {
        this.roleUserCache.set(role, { id: row.id, name: row.name, email: row.email });
      }
    }
  }

  private async refreshRolePermissionCache(): Promise<void> {
    const rows = await db
      .select({
        roleCode: roles.code,
        permissionCode: permissions.code
      })
      .from(rolePermissions)
      .innerJoin(roles, eq(rolePermissions.roleId, roles.id))
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id));

    this.rolePermissionCache.clear();
    for (const role of Object.keys(ROLE_PERMISSIONS) as Role[]) {
      this.rolePermissionCache.set(role, []);
    }

    for (const row of rows) {
      const role = this.coerceRole(row.roleCode);
      const current = this.rolePermissionCache.get(role) ?? [];
      const permission = row.permissionCode as Permission;
      if (!current.includes(permission)) {
        current.push(permission);
      }
      this.rolePermissionCache.set(role, current);
    }
  }

  private async countRows(table: any): Promise<number> {
    const rows = await db.select({ count: sql<number>`count(*)` }).from(table);
    return this.asNumber(rows[0]?.count);
  }

  private async seedIfNeeded(): Promise<void> {
    const roleCount = await this.countRows(roles);
    if (roleCount === 0) {
      await db.insert(roles).values(
        ROLE_SEED.map((item) => ({
          code: item.code,
          name: item.name,
          description: item.description,
          createdAt: new Date(),
          updatedAt: new Date()
        }))
      );
      this.logger.log("Seeded roles.");
    }

    const permissionCodes = Array.from(new Set(Object.values(ROLE_PERMISSIONS).flat())) as Permission[];
    const permissionCount = await this.countRows(permissions);
    if (permissionCount === 0) {
      await db.insert(permissions).values(
        permissionCodes.map((code) => ({
          code,
          name: code,
          description: `Permission ${code}`,
          createdAt: new Date()
        }))
      );
      this.logger.log("Seeded permissions.");
    }

    const roleRows = await db.select({ id: roles.id, code: roles.code }).from(roles);
    const permissionRows = await db.select({ id: permissions.id, code: permissions.code }).from(permissions);
    const roleIdByCode = new Map(roleRows.map((item) => [this.coerceRole(item.code), item.id]));
    const permissionIdByCode = new Map(permissionRows.map((item) => [item.code as Permission, item.id]));

    const rolePermissionCount = await this.countRows(rolePermissions);
    if (rolePermissionCount === 0) {
      const values: Array<{ roleId: string; permissionId: string; createdAt: Date }> = [];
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
          values.push({ roleId, permissionId, createdAt: new Date() });
        }
      }
      if (values.length > 0) {
        await db.insert(rolePermissions).values(values);
      }
      this.logger.log("Seeded role-permissions.");
    }

    const userCount = await this.countRows(users);
    if (userCount === 0) {
      const defaultPassword = process.env.DB_DEFAULT_USER_PASSWORD ?? "Admin123!";
      const defaultPasswordHash = await hash(defaultPassword, 10);
      const insertedUsers = await db
        .insert(users)
        .values([
          {
            name: "Nero Admin",
            email: "nero@factory.local",
            passwordHash: defaultPasswordHash,
            status: "ACTIVE",
            defaultRoleId: roleIdByCode.get("SUPER_ADMIN")!,
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            name: "Rina Produksi",
            email: "rina@factory.local",
            passwordHash: defaultPasswordHash,
            status: "ACTIVE",
            defaultRoleId: roleIdByCode.get("PRODUKSI")!,
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            name: "Budi Gudang",
            email: "budi@factory.local",
            passwordHash: defaultPasswordHash,
            status: "ACTIVE",
            defaultRoleId: roleIdByCode.get("GUDANG")!,
            createdAt: new Date(),
            updatedAt: new Date()
          },
          {
            name: "Dimas Distribusi",
            email: "dimas@factory.local",
            passwordHash: defaultPasswordHash,
            status: "ACTIVE",
            defaultRoleId: roleIdByCode.get("DISTRIBUSI")!,
            createdAt: new Date(),
            updatedAt: new Date()
          }
        ])
        .returning({ id: users.id, defaultRoleId: users.defaultRoleId });

      await db.insert(userRoles).values(
        insertedUsers.map((item) => ({
          userId: item.id,
          roleId: item.defaultRoleId!,
          createdAt: new Date()
        }))
      );
      this.logger.log("Seeded users.");
    }

    const seedMode = (process.env.DB_SEED_MODE ?? "full").toLowerCase();
    if (seedMode !== "full") {
      this.logger.log(`DB_SEED_MODE=${seedMode}. Skip demo domain seed.`);
      return;
    }

    if ((await this.countRows(products)) === 0) {
      await db.insert(products).values([
        { name: "T-Shirt Basic", category: "Top", isActive: true, createdAt: new Date(), updatedAt: new Date() },
        { name: "Hoodie Urban", category: "Outer", isActive: true, createdAt: new Date(), updatedAt: new Date() },
        { name: "Jacket Utility", category: "Outer", isActive: true, createdAt: new Date(), updatedAt: new Date() },
        { name: "Polo Office", category: "Top", isActive: false, createdAt: new Date(), updatedAt: new Date() }
      ]);
    }

    if ((await this.countRows(productVariants)) === 0) {
      const productRows = await db.select({ id: products.id, name: products.name }).from(products);
      const productMap = new Map(productRows.map((item) => [item.name, item.id]));
      await db.insert(productVariants).values([
        { productId: productMap.get("T-Shirt Basic")!, variantName: "Black/M", size: "M", color: "Black", createdAt: new Date(), updatedAt: new Date() },
        { productId: productMap.get("T-Shirt Basic")!, variantName: "White/L", size: "L", color: "White", createdAt: new Date(), updatedAt: new Date() },
        { productId: productMap.get("Hoodie Urban")!, variantName: "Navy/XL", size: "XL", color: "Navy", createdAt: new Date(), updatedAt: new Date() },
        { productId: productMap.get("Jacket Utility")!, variantName: "Olive/M", size: "M", color: "Olive", createdAt: new Date(), updatedAt: new Date() }
      ]);
    }

    if ((await this.countRows(skus)) === 0) {
      const variantRows = await db
        .select({ id: productVariants.id, variantName: productVariants.variantName, productName: products.name })
        .from(productVariants)
        .innerJoin(products, eq(productVariants.productId, products.id));
      const variantMap = new Map(variantRows.map((item) => [`${item.productName}::${item.variantName}`, item.id]));
      await db.insert(skus).values([
        { variantId: variantMap.get("T-Shirt Basic::Black/M")!, skuCode: "SKU-TSH-BLK-M", unit: "pcs", createdAt: new Date(), updatedAt: new Date() },
        { variantId: variantMap.get("T-Shirt Basic::White/L")!, skuCode: "SKU-TSH-WHT-L", unit: "pcs", createdAt: new Date(), updatedAt: new Date() },
        { variantId: variantMap.get("Hoodie Urban::Navy/XL")!, skuCode: "SKU-HOO-NVY-XL", unit: "pcs", createdAt: new Date(), updatedAt: new Date() },
        { variantId: variantMap.get("Jacket Utility::Olive/M")!, skuCode: "SKU-JKT-OLV-M", unit: "pcs", createdAt: new Date(), updatedAt: new Date() }
      ]);
    }

    if ((await this.countRows(warehouses)) === 0) {
      await db.insert(warehouses).values([
        { code: "WH-A", name: "Gudang Alpha", createdAt: new Date(), updatedAt: new Date() },
        { code: "WH-B", name: "Gudang Bravo", createdAt: new Date(), updatedAt: new Date() }
      ]);
    }

    if ((await this.countRows(locations)) === 0) {
      const warehouseRows = await db.select({ id: warehouses.id, code: warehouses.code }).from(warehouses);
      const warehouseMap = new Map(warehouseRows.map((item) => [item.code, item.id]));
      await db.insert(locations).values([
        { warehouseId: warehouseMap.get("WH-A")!, locationCode: "A-01-R1", status: "ACTIVE", capacity: 500, createdAt: new Date(), updatedAt: new Date() },
        { warehouseId: warehouseMap.get("WH-A")!, locationCode: "A-01-R2", status: "ACTIVE", capacity: 450, createdAt: new Date(), updatedAt: new Date() },
        { warehouseId: warehouseMap.get("WH-A")!, locationCode: "A-02-R4", status: "ACTIVE", capacity: 380, createdAt: new Date(), updatedAt: new Date() },
        { warehouseId: warehouseMap.get("WH-B")!, locationCode: "B-03-R1", status: "ACTIVE", capacity: 420, createdAt: new Date(), updatedAt: new Date() },
        { warehouseId: warehouseMap.get("WH-B")!, locationCode: "B-03-R2", status: "HOLD", capacity: 300, createdAt: new Date(), updatedAt: new Date() }
      ]);
    }

    if ((await this.countRows(skuLocationStocks)) === 0) {
      const skuRows = await db.select({ id: skus.id, code: skus.skuCode }).from(skus);
      const locationRows = await db.select({ id: locations.id, code: locations.locationCode }).from(locations);
      const skuMap = new Map(skuRows.map((item) => [item.code, item.id]));
      const locationMap = new Map(locationRows.map((item) => [item.code, item.id]));
      await db.insert(skuLocationStocks).values([
        { skuId: skuMap.get("SKU-TSH-BLK-M")!, locationId: locationMap.get("A-01-R1")!, qty: 212, updatedAt: new Date() },
        { skuId: skuMap.get("SKU-TSH-BLK-M")!, locationId: locationMap.get("A-01-R2")!, qty: 145, updatedAt: new Date() },
        { skuId: skuMap.get("SKU-TSH-BLK-M")!, locationId: locationMap.get("B-03-R1")!, qty: 75, updatedAt: new Date() },
        { skuId: skuMap.get("SKU-TSH-WHT-L")!, locationId: locationMap.get("A-01-R2")!, qty: 162, updatedAt: new Date() },
        { skuId: skuMap.get("SKU-TSH-WHT-L")!, locationId: locationMap.get("B-03-R1")!, qty: 56, updatedAt: new Date() },
        { skuId: skuMap.get("SKU-HOO-NVY-XL")!, locationId: locationMap.get("A-02-R4")!, qty: 72, updatedAt: new Date() },
        { skuId: skuMap.get("SKU-HOO-NVY-XL")!, locationId: locationMap.get("B-03-R1")!, qty: 24, updatedAt: new Date() },
        { skuId: skuMap.get("SKU-JKT-OLV-M")!, locationId: locationMap.get("A-02-R4")!, qty: 42, updatedAt: new Date() }
      ]);
    }
  }
}
