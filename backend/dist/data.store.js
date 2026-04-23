"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var DataStoreService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.DataStoreService = void 0;
const common_1 = require("@nestjs/common");
const bcryptjs_1 = require("bcryptjs");
const drizzle_orm_1 = require("drizzle-orm");
const crypto_1 = require("crypto");
const domain_1 = require("./domain");
const client_1 = require("./db/client");
const schema_1 = require("./db/schema");
const ROLE_SEED = [
    { code: "SUPER_ADMIN", name: "Super Admin", description: "Kontrol penuh sistem" },
    { code: "PRODUKSI", name: "User Produksi", description: "Inbound produksi" },
    { code: "GUDANG", name: "User Gudang", description: "Transfer, opname, adjustment" },
    { code: "DISTRIBUSI", name: "User Distribusi", description: "Outbound dan picking" }
];
let DataStoreService = DataStoreService_1 = class DataStoreService {
    constructor() {
        this.logger = new common_1.Logger(DataStoreService_1.name);
        this.roleUserCache = new Map();
        this.rolePermissionCache = new Map();
        this.sessions = new Map();
        this.sessionTtlMs = Number.parseInt(process.env.AUTH_SESSION_TTL_MS ?? "28800000", 10);
    }
    async onModuleInit() {
        await this.seedIfNeeded();
        await this.refreshRoleUserCache();
        await this.refreshRolePermissionCache();
    }
    getPermissionsForRole(role) {
        return this.rolePermissionCache.get(role) ?? [];
    }
    async getPermissionsForRoleDb(role) {
        const rows = await client_1.db
            .select({
            code: schema_1.permissions.code
        })
            .from(schema_1.rolePermissions)
            .innerJoin(schema_1.roles, (0, drizzle_orm_1.eq)(schema_1.rolePermissions.roleId, schema_1.roles.id))
            .innerJoin(schema_1.permissions, (0, drizzle_orm_1.eq)(schema_1.rolePermissions.permissionId, schema_1.permissions.id))
            .where((0, drizzle_orm_1.eq)(schema_1.roles.code, role));
        const mapped = Array.from(new Set(rows.map((row) => row.code)));
        this.rolePermissionCache.set(role, mapped);
        return mapped;
    }
    async hasPermissionForRole(role, permission) {
        const permissions = await this.getPermissionsForRoleDb(role);
        return permissions.includes(permission);
    }
    hasPermission(role, permission) {
        return this.getPermissionsForRole(role).includes(permission);
    }
    async login(email, password, ip) {
        const normalizedEmail = email.trim().toLowerCase();
        if (!normalizedEmail || !password) {
            throw new common_1.UnauthorizedException({
                message: "Email atau password tidak valid.",
                code: "INVALID_CREDENTIALS"
            });
        }
        const rows = await client_1.db
            .select({
            id: schema_1.users.id,
            name: schema_1.users.name,
            email: schema_1.users.email,
            status: schema_1.users.status,
            passwordHash: schema_1.users.passwordHash,
            roleCode: schema_1.roles.code
        })
            .from(schema_1.users)
            .leftJoin(schema_1.roles, (0, drizzle_orm_1.eq)(schema_1.users.defaultRoleId, schema_1.roles.id))
            .where((0, drizzle_orm_1.eq)(schema_1.users.email, normalizedEmail))
            .limit(1);
        const found = rows[0];
        if (!found || found.status !== "ACTIVE" || !found.passwordHash) {
            throw new common_1.UnauthorizedException({
                message: "Email atau password salah.",
                code: "INVALID_CREDENTIALS"
            });
        }
        const isValidPassword = await (0, bcryptjs_1.compare)(password, found.passwordHash);
        if (!isValidPassword) {
            throw new common_1.UnauthorizedException({
                message: "Email atau password salah.",
                code: "INVALID_CREDENTIALS"
            });
        }
        const role = this.coerceRole(found.roleCode);
        const actor = {
            id: found.id,
            name: found.name,
            email: found.email,
            role,
            permissions: this.getPermissionsForRole(role)
        };
        const authToken = this.issueSession(actor);
        await client_1.db.insert(schema_1.loginLogs).values({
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
    meByToken(token) {
        const actor = this.resolveActorByToken(token);
        return {
            ...actor,
            authToken: token
        };
    }
    resolveActorByToken(token) {
        const actor = this.resolveSessionOrThrow(token);
        return {
            ...actor,
            permissions: this.getPermissionsForRole(actor.role)
        };
    }
    async logoutByToken(token, ip) {
        const actor = this.resolveSessionOrThrow(token);
        this.sessions.delete(token);
        await this.recordAudit("Auth", "Logout", actor, ip);
        return { ok: true };
    }
    async listProducts() {
        const rows = await client_1.db.select().from(schema_1.products).orderBy((0, drizzle_orm_1.asc)(schema_1.products.name));
        return rows.map((row) => ({
            id: row.id,
            name: row.name,
            category: row.category,
            status: row.isActive ? "ACTIVE" : "INACTIVE"
        }));
    }
    async listVariants() {
        const rows = await client_1.db
            .select({
            id: schema_1.productVariants.id,
            productId: schema_1.products.id,
            productName: schema_1.products.name,
            variantName: schema_1.productVariants.variantName,
            size: schema_1.productVariants.size,
            color: schema_1.productVariants.color,
            skuId: schema_1.skus.id,
            skuCode: schema_1.skus.skuCode,
            unit: schema_1.skus.unit
        })
            .from(schema_1.productVariants)
            .innerJoin(schema_1.products, (0, drizzle_orm_1.eq)(schema_1.productVariants.productId, schema_1.products.id))
            .leftJoin(schema_1.skus, (0, drizzle_orm_1.eq)(schema_1.skus.variantId, schema_1.productVariants.id))
            .orderBy((0, drizzle_orm_1.asc)(schema_1.products.name), (0, drizzle_orm_1.asc)(schema_1.productVariants.variantName));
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
    async listSkus() {
        const rows = await client_1.db
            .select({
            id: schema_1.skus.id,
            code: schema_1.skus.skuCode,
            productName: schema_1.products.name,
            variantName: schema_1.productVariants.variantName,
            unit: schema_1.skus.unit
        })
            .from(schema_1.skus)
            .innerJoin(schema_1.productVariants, (0, drizzle_orm_1.eq)(schema_1.skus.variantId, schema_1.productVariants.id))
            .innerJoin(schema_1.products, (0, drizzle_orm_1.eq)(schema_1.productVariants.productId, schema_1.products.id))
            .orderBy((0, drizzle_orm_1.asc)(schema_1.skus.skuCode));
        return rows.map((row) => ({
            id: row.id,
            code: row.code,
            productName: row.productName,
            variantName: row.variantName,
            unit: row.unit
        }));
    }
    async listWarehouses() {
        const rows = await client_1.db.select().from(schema_1.warehouses).orderBy((0, drizzle_orm_1.asc)(schema_1.warehouses.code));
        return rows.map((row) => ({ id: row.id, code: row.code, name: row.name }));
    }
    async listLocations() {
        const rows = await client_1.db
            .select({
            id: schema_1.locations.id,
            warehouseId: schema_1.locations.warehouseId,
            warehouseCode: schema_1.warehouses.code,
            locationCode: schema_1.locations.locationCode,
            status: schema_1.locations.status,
            capacity: schema_1.locations.capacity
        })
            .from(schema_1.locations)
            .innerJoin(schema_1.warehouses, (0, drizzle_orm_1.eq)(schema_1.locations.warehouseId, schema_1.warehouses.id))
            .orderBy((0, drizzle_orm_1.asc)(schema_1.warehouses.code), (0, drizzle_orm_1.asc)(schema_1.locations.locationCode));
        return rows.map((row) => ({
            id: row.id,
            warehouseId: row.warehouseId,
            warehouseCode: row.warehouseCode,
            locationCode: row.locationCode,
            status: row.status,
            capacity: row.capacity
        }));
    }
    async listUsers() {
        const rows = await client_1.db
            .select({
            id: schema_1.users.id,
            name: schema_1.users.name,
            email: schema_1.users.email,
            roleCode: schema_1.roles.code,
            status: schema_1.users.status
        })
            .from(schema_1.users)
            .leftJoin(schema_1.roles, (0, drizzle_orm_1.eq)(schema_1.users.defaultRoleId, schema_1.roles.id))
            .orderBy((0, drizzle_orm_1.asc)(schema_1.users.name));
        return rows.map((row) => ({
            id: row.id,
            name: row.name,
            email: row.email,
            role: this.coerceRole(row.roleCode),
            status: row.status
        }));
    }
    async listRoles() {
        const rows = await client_1.db.select({ code: schema_1.roles.code }).from(schema_1.roles).orderBy((0, drizzle_orm_1.asc)(schema_1.roles.code));
        return rows.map((row) => this.coerceRole(row.code));
    }
    async listPermissions() {
        const rows = await client_1.db.select({ code: schema_1.permissions.code }).from(schema_1.permissions).orderBy((0, drizzle_orm_1.asc)(schema_1.permissions.code));
        return rows.map((row) => row.code);
    }
    async listRolePermissionMatrix() {
        const roleRows = await this.listRoles();
        const mappingRows = await client_1.db
            .select({
            roleCode: schema_1.roles.code,
            permissionCode: schema_1.permissions.code
        })
            .from(schema_1.rolePermissions)
            .innerJoin(schema_1.roles, (0, drizzle_orm_1.eq)(schema_1.rolePermissions.roleId, schema_1.roles.id))
            .innerJoin(schema_1.permissions, (0, drizzle_orm_1.eq)(schema_1.rolePermissions.permissionId, schema_1.permissions.id));
        const map = new Map(roleRows.map((role) => [role, []]));
        for (const row of mappingRows) {
            const role = this.coerceRole(row.roleCode);
            const current = map.get(role) ?? [];
            const permission = row.permissionCode;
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
    async createProduct(payload, actor, ip) {
        const name = payload.name.trim();
        const category = payload.category.trim();
        try {
            const inserted = await client_1.db
                .insert(schema_1.products)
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
        }
        catch (error) {
            if (this.isUniqueViolation(error)) {
                throw new common_1.ConflictException("Nama product sudah digunakan.");
            }
            throw error;
        }
    }
    async updateProduct(id, payload, actor, ip) {
        const updates = {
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
            throw new common_1.BadRequestException("Tidak ada perubahan data product.");
        }
        try {
            const updated = await client_1.db.update(schema_1.products).set(updates).where((0, drizzle_orm_1.eq)(schema_1.products.id, id)).returning();
            if (!updated[0]) {
                throw new common_1.NotFoundException("Product tidak ditemukan.");
            }
            await this.recordAudit("Master Product", `Update product ${updated[0].name}`, actor, ip);
            return {
                id: updated[0].id,
                name: updated[0].name,
                category: updated[0].category,
                status: updated[0].isActive ? "ACTIVE" : "INACTIVE"
            };
        }
        catch (error) {
            if (this.isUniqueViolation(error)) {
                throw new common_1.ConflictException("Nama product sudah digunakan.");
            }
            throw error;
        }
    }
    async deleteProduct(id, actor, ip) {
        const variantCountRows = await client_1.db
            .select({ count: (0, drizzle_orm_1.sql) `count(*)` })
            .from(schema_1.productVariants)
            .where((0, drizzle_orm_1.eq)(schema_1.productVariants.productId, id));
        if (this.asNumber(variantCountRows[0]?.count) > 0) {
            throw new common_1.ConflictException("Product masih memiliki variant. Hapus variant terlebih dahulu.");
        }
        const deleted = await client_1.db.delete(schema_1.products).where((0, drizzle_orm_1.eq)(schema_1.products.id, id)).returning({ name: schema_1.products.name });
        if (!deleted[0]) {
            throw new common_1.NotFoundException("Product tidak ditemukan.");
        }
        await this.recordAudit("Master Product", `Delete product ${deleted[0].name}`, actor, ip);
        return { ok: true };
    }
    async createVariantWithSku(payload, actor, ip) {
        const productRow = await client_1.db.select({ id: schema_1.products.id }).from(schema_1.products).where((0, drizzle_orm_1.eq)(schema_1.products.id, payload.productId)).limit(1);
        if (!productRow[0]) {
            throw new common_1.NotFoundException("Product untuk variant tidak ditemukan.");
        }
        try {
            const insertedVariantId = await client_1.db.transaction(async (tx) => {
                const variantInserted = await tx
                    .insert(schema_1.productVariants)
                    .values({
                    productId: payload.productId,
                    variantName: payload.variantName.trim(),
                    size: payload.size.trim(),
                    color: payload.color.trim(),
                    createdAt: new Date(),
                    updatedAt: new Date()
                })
                    .returning({ id: schema_1.productVariants.id });
                await tx.insert(schema_1.skus).values({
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
        }
        catch (error) {
            if (this.isUniqueViolation(error)) {
                throw new common_1.ConflictException("Variant atau SKU code sudah digunakan.");
            }
            throw error;
        }
    }
    async updateVariantWithSku(id, payload, actor, ip) {
        const existing = await this.getVariantByIdOrThrow(id);
        if (payload.productId) {
            const productExists = await client_1.db.select({ id: schema_1.products.id }).from(schema_1.products).where((0, drizzle_orm_1.eq)(schema_1.products.id, payload.productId)).limit(1);
            if (!productExists[0]) {
                throw new common_1.NotFoundException("Product tujuan variant tidak ditemukan.");
            }
        }
        const variantUpdates = {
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
        const skuUpdates = {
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
            throw new common_1.BadRequestException("Tidak ada perubahan variant/SKU.");
        }
        try {
            await client_1.db.transaction(async (tx) => {
                if (hasVariantChange) {
                    await tx.update(schema_1.productVariants).set(variantUpdates).where((0, drizzle_orm_1.eq)(schema_1.productVariants.id, id));
                }
                if (hasSkuChange) {
                    const existingSku = await tx.select({ id: schema_1.skus.id }).from(schema_1.skus).where((0, drizzle_orm_1.eq)(schema_1.skus.variantId, id)).limit(1);
                    if (existingSku[0]) {
                        await tx.update(schema_1.skus).set(skuUpdates).where((0, drizzle_orm_1.eq)(schema_1.skus.variantId, id));
                    }
                    else {
                        await tx.insert(schema_1.skus).values({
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
        }
        catch (error) {
            if (this.isUniqueViolation(error)) {
                throw new common_1.ConflictException("Variant atau SKU code sudah digunakan.");
            }
            throw error;
        }
    }
    async deleteVariant(id, actor, ip) {
        const existing = await this.getVariantByIdOrThrow(id);
        try {
            const deleted = await client_1.db.delete(schema_1.productVariants).where((0, drizzle_orm_1.eq)(schema_1.productVariants.id, id)).returning({ id: schema_1.productVariants.id });
            if (!deleted[0]) {
                throw new common_1.NotFoundException("Variant tidak ditemukan.");
            }
        }
        catch (error) {
            if (this.isForeignKeyViolation(error)) {
                throw new common_1.ConflictException("Variant/SKU sudah dipakai transaksi atau stok.");
            }
            throw error;
        }
        await this.recordAudit("Master Variant", `Delete variant ${existing.variantName}`, actor, ip);
        return { ok: true };
    }
    async createWarehouse(payload, actor, ip) {
        try {
            const inserted = await client_1.db
                .insert(schema_1.warehouses)
                .values({
                code: payload.code.trim(),
                name: payload.name.trim(),
                createdAt: new Date(),
                updatedAt: new Date()
            })
                .returning();
            await this.recordAudit("Master Warehouse", `Create warehouse ${inserted[0].code}`, actor, ip);
            return { id: inserted[0].id, code: inserted[0].code, name: inserted[0].name };
        }
        catch (error) {
            if (this.isUniqueViolation(error)) {
                throw new common_1.ConflictException("Kode warehouse sudah digunakan.");
            }
            throw error;
        }
    }
    async updateWarehouse(id, payload, actor, ip) {
        const updates = {
            updatedAt: new Date()
        };
        if (payload.code !== undefined) {
            updates.code = payload.code.trim();
        }
        if (payload.name !== undefined) {
            updates.name = payload.name.trim();
        }
        if (Object.keys(updates).length === 1) {
            throw new common_1.BadRequestException("Tidak ada perubahan data warehouse.");
        }
        try {
            const updated = await client_1.db.update(schema_1.warehouses).set(updates).where((0, drizzle_orm_1.eq)(schema_1.warehouses.id, id)).returning();
            if (!updated[0]) {
                throw new common_1.NotFoundException("Warehouse tidak ditemukan.");
            }
            await this.recordAudit("Master Warehouse", `Update warehouse ${updated[0].code}`, actor, ip);
            return { id: updated[0].id, code: updated[0].code, name: updated[0].name };
        }
        catch (error) {
            if (this.isUniqueViolation(error)) {
                throw new common_1.ConflictException("Kode warehouse sudah digunakan.");
            }
            throw error;
        }
    }
    async deleteWarehouse(id, actor, ip) {
        const locationCountRows = await client_1.db
            .select({ count: (0, drizzle_orm_1.sql) `count(*)` })
            .from(schema_1.locations)
            .where((0, drizzle_orm_1.eq)(schema_1.locations.warehouseId, id));
        if (this.asNumber(locationCountRows[0]?.count) > 0) {
            throw new common_1.ConflictException("Warehouse masih memiliki lokasi. Hapus lokasi terlebih dahulu.");
        }
        const deleted = await client_1.db.delete(schema_1.warehouses).where((0, drizzle_orm_1.eq)(schema_1.warehouses.id, id)).returning({ code: schema_1.warehouses.code });
        if (!deleted[0]) {
            throw new common_1.NotFoundException("Warehouse tidak ditemukan.");
        }
        await this.recordAudit("Master Warehouse", `Delete warehouse ${deleted[0].code}`, actor, ip);
        return { ok: true };
    }
    async createLocation(payload, actor, ip) {
        const wh = await client_1.db.select({ id: schema_1.warehouses.id }).from(schema_1.warehouses).where((0, drizzle_orm_1.eq)(schema_1.warehouses.id, payload.warehouseId)).limit(1);
        if (!wh[0]) {
            throw new common_1.NotFoundException("Warehouse untuk lokasi tidak ditemukan.");
        }
        try {
            const inserted = await client_1.db
                .insert(schema_1.locations)
                .values({
                warehouseId: payload.warehouseId,
                locationCode: payload.locationCode.trim(),
                status: payload.status,
                capacity: payload.capacity,
                createdAt: new Date(),
                updatedAt: new Date()
            })
                .returning({ id: schema_1.locations.id });
            const created = await this.getLocationItemByIdOrThrow(inserted[0].id);
            await this.recordAudit("Master Location", `Create location ${created.locationCode}`, actor, ip);
            return created;
        }
        catch (error) {
            if (this.isUniqueViolation(error)) {
                throw new common_1.ConflictException("Location code sudah dipakai di warehouse tersebut.");
            }
            throw error;
        }
    }
    async updateLocation(id, payload, actor, ip) {
        const existing = await this.getLocationItemByIdOrThrow(id);
        if (payload.warehouseId) {
            const wh = await client_1.db.select({ id: schema_1.warehouses.id }).from(schema_1.warehouses).where((0, drizzle_orm_1.eq)(schema_1.warehouses.id, payload.warehouseId)).limit(1);
            if (!wh[0]) {
                throw new common_1.NotFoundException("Warehouse tujuan lokasi tidak ditemukan.");
            }
        }
        const updates = {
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
            throw new common_1.BadRequestException("Tidak ada perubahan data lokasi.");
        }
        try {
            const updated = await client_1.db.update(schema_1.locations).set(updates).where((0, drizzle_orm_1.eq)(schema_1.locations.id, id)).returning({ id: schema_1.locations.id });
            if (!updated[0]) {
                throw new common_1.NotFoundException("Lokasi tidak ditemukan.");
            }
            const updatedItem = await this.getLocationItemByIdOrThrow(id);
            await this.recordAudit("Master Location", `Update location ${existing.locationCode} -> ${updatedItem.locationCode}`, actor, ip);
            return updatedItem;
        }
        catch (error) {
            if (this.isUniqueViolation(error)) {
                throw new common_1.ConflictException("Location code sudah dipakai di warehouse tersebut.");
            }
            if (this.isForeignKeyViolation(error)) {
                throw new common_1.ConflictException("Lokasi tidak bisa dipindah warehouse karena sudah dipakai transaksi/stok.");
            }
            throw error;
        }
    }
    async deleteLocation(id, actor, ip) {
        const current = await this.getLocationItemByIdOrThrow(id);
        const stockCountRows = await client_1.db
            .select({ count: (0, drizzle_orm_1.sql) `count(*)` })
            .from(schema_1.skuLocationStocks)
            .where((0, drizzle_orm_1.eq)(schema_1.skuLocationStocks.locationId, id));
        if (this.asNumber(stockCountRows[0]?.count) > 0) {
            throw new common_1.ConflictException("Lokasi masih memiliki stok.");
        }
        try {
            const deleted = await client_1.db.delete(schema_1.locations).where((0, drizzle_orm_1.eq)(schema_1.locations.id, id)).returning({ id: schema_1.locations.id });
            if (!deleted[0]) {
                throw new common_1.NotFoundException("Lokasi tidak ditemukan.");
            }
        }
        catch (error) {
            if (this.isForeignKeyViolation(error)) {
                throw new common_1.ConflictException("Lokasi sudah dipakai transaksi dan tidak dapat dihapus.");
            }
            throw error;
        }
        await this.recordAudit("Master Location", `Delete location ${current.locationCode}`, actor, ip);
        return { ok: true };
    }
    async createUser(payload, actor, ip) {
        const roleId = await this.getRoleIdOrThrow(payload.role);
        const passwordHash = await (0, bcryptjs_1.hash)(payload.password, 10);
        try {
            const inserted = await client_1.db.transaction(async (tx) => {
                const userRows = await tx
                    .insert(schema_1.users)
                    .values({
                    name: payload.name.trim(),
                    email: payload.email.trim().toLowerCase(),
                    passwordHash,
                    status: payload.status,
                    defaultRoleId: roleId,
                    createdAt: new Date(),
                    updatedAt: new Date()
                })
                    .returning({ id: schema_1.users.id, name: schema_1.users.name, email: schema_1.users.email, status: schema_1.users.status });
                await tx.insert(schema_1.userRoles).values({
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
        }
        catch (error) {
            if (this.isUniqueViolation(error)) {
                throw new common_1.ConflictException("Email user sudah digunakan.");
            }
            throw error;
        }
    }
    async updateUser(id, payload, actor, ip) {
        const existing = await this.getUserItemByIdOrThrow(id);
        if (id === actor.id && payload.status === "INACTIVE") {
            throw new common_1.ConflictException("Tidak bisa menonaktifkan akun sendiri.");
        }
        if (id === actor.id && payload.role !== undefined && payload.role !== existing.role) {
            throw new common_1.ConflictException("Tidak bisa mengubah role akun sendiri.");
        }
        const willDemoteSuperAdmin = existing.role === "SUPER_ADMIN" && payload.role !== undefined && payload.role !== "SUPER_ADMIN";
        const willDeactivateSuperAdmin = existing.role === "SUPER_ADMIN" && payload.status === "INACTIVE";
        if (willDemoteSuperAdmin || willDeactivateSuperAdmin) {
            const superAdminCountRows = await client_1.db
                .select({ count: (0, drizzle_orm_1.sql) `count(*)` })
                .from(schema_1.users)
                .innerJoin(schema_1.roles, (0, drizzle_orm_1.eq)(schema_1.users.defaultRoleId, schema_1.roles.id))
                .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.roles.code, "SUPER_ADMIN"), (0, drizzle_orm_1.eq)(schema_1.users.status, "ACTIVE")));
            if (this.asNumber(superAdminCountRows[0]?.count) <= 1) {
                throw new common_1.ConflictException("Minimal harus ada satu user super admin aktif.");
            }
        }
        const updates = {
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
            updates.passwordHash = await (0, bcryptjs_1.hash)(payload.password, 10);
        }
        const hasUserChange = Object.keys(updates).length > 1;
        const hasRoleChange = payload.role !== undefined && payload.role !== existing.role;
        if (!hasUserChange && !hasRoleChange) {
            throw new common_1.BadRequestException("Tidak ada perubahan data user.");
        }
        const roleId = hasRoleChange ? await this.getRoleIdOrThrow(payload.role) : null;
        try {
            await client_1.db.transaction(async (tx) => {
                if (hasUserChange || hasRoleChange) {
                    await tx
                        .update(schema_1.users)
                        .set({
                        ...updates,
                        ...(hasRoleChange ? { defaultRoleId: roleId } : {})
                    })
                        .where((0, drizzle_orm_1.eq)(schema_1.users.id, id));
                }
                if (hasRoleChange && roleId) {
                    await tx.delete(schema_1.userRoles).where((0, drizzle_orm_1.eq)(schema_1.userRoles.userId, id));
                    await tx.insert(schema_1.userRoles).values({
                        userId: id,
                        roleId,
                        createdAt: new Date()
                    });
                }
            });
        }
        catch (error) {
            if (this.isUniqueViolation(error)) {
                throw new common_1.ConflictException("Email user sudah digunakan.");
            }
            throw error;
        }
        await this.refreshRoleUserCache();
        const updated = await this.getUserItemByIdOrThrow(id);
        await this.recordAudit("Master User", `Update user ${updated.email}`, actor, ip);
        return updated;
    }
    async deleteUser(id, actor, ip) {
        const existing = await this.getUserItemByIdOrThrow(id);
        if (id === actor.id) {
            throw new common_1.ConflictException("Tidak bisa menghapus akun sendiri.");
        }
        if (existing.role === "SUPER_ADMIN") {
            const superAdminCountRows = await client_1.db
                .select({ count: (0, drizzle_orm_1.sql) `count(*)` })
                .from(schema_1.users)
                .innerJoin(schema_1.roles, (0, drizzle_orm_1.eq)(schema_1.users.defaultRoleId, schema_1.roles.id))
                .where((0, drizzle_orm_1.eq)(schema_1.roles.code, "SUPER_ADMIN"));
            if (this.asNumber(superAdminCountRows[0]?.count) <= 1) {
                throw new common_1.ConflictException("Minimal harus ada satu user super admin.");
            }
        }
        try {
            const deleted = await client_1.db.delete(schema_1.users).where((0, drizzle_orm_1.eq)(schema_1.users.id, id)).returning({ id: schema_1.users.id });
            if (!deleted[0]) {
                throw new common_1.NotFoundException("User tidak ditemukan.");
            }
        }
        catch (error) {
            if (this.isForeignKeyViolation(error)) {
                throw new common_1.ConflictException("User sudah dipakai transaksi/audit dan tidak dapat dihapus.");
            }
            throw error;
        }
        await this.refreshRoleUserCache();
        await this.recordAudit("Master User", `Delete user ${existing.email}`, actor, ip);
        return { ok: true };
    }
    async updateRolePermissions(roleCode, permissionCodes, actor, ip) {
        const roleId = await this.getRoleIdOrThrow(roleCode);
        const deduped = Array.from(new Set(permissionCodes));
        const permissionRows = deduped.length
            ? await client_1.db.select({ id: schema_1.permissions.id, code: schema_1.permissions.code }).from(schema_1.permissions).where((0, drizzle_orm_1.inArray)(schema_1.permissions.code, deduped))
            : [];
        const found = new Set(permissionRows.map((row) => row.code));
        const missing = deduped.filter((code) => !found.has(code));
        if (missing.length > 0) {
            throw new common_1.BadRequestException(`Permission tidak valid: ${missing.join(", ")}`);
        }
        await client_1.db.transaction(async (tx) => {
            await tx.delete(schema_1.rolePermissions).where((0, drizzle_orm_1.eq)(schema_1.rolePermissions.roleId, roleId));
            if (permissionRows.length > 0) {
                await tx.insert(schema_1.rolePermissions).values(permissionRows.map((item) => ({
                    roleId,
                    permissionId: item.id,
                    createdAt: new Date()
                })));
            }
        });
        await this.refreshRolePermissionCache();
        await this.recordAudit("Master Role", `Update role permissions ${roleCode}`, actor, ip);
        return {
            role: roleCode,
            permissions: deduped
        };
    }
    async getStocksByLocation() {
        const rows = await client_1.db
            .select({
            skuId: schema_1.skus.id,
            skuCode: schema_1.skus.skuCode,
            locationCode: schema_1.locations.locationCode,
            warehouseCode: schema_1.warehouses.code,
            qty: schema_1.skuLocationStocks.qty
        })
            .from(schema_1.skuLocationStocks)
            .innerJoin(schema_1.skus, (0, drizzle_orm_1.eq)(schema_1.skuLocationStocks.skuId, schema_1.skus.id))
            .innerJoin(schema_1.locations, (0, drizzle_orm_1.eq)(schema_1.skuLocationStocks.locationId, schema_1.locations.id))
            .innerJoin(schema_1.warehouses, (0, drizzle_orm_1.eq)(schema_1.locations.warehouseId, schema_1.warehouses.id))
            .orderBy((0, drizzle_orm_1.asc)(schema_1.skus.skuCode), (0, drizzle_orm_1.asc)(schema_1.locations.locationCode));
        return rows.map((row) => ({
            skuId: row.skuId,
            skuCode: row.skuCode,
            locationCode: row.locationCode,
            warehouseCode: row.warehouseCode,
            qty: row.qty,
            status: this.stockStatus(row.qty)
        }));
    }
    async getStocksSummary() {
        const byLocation = await this.getStocksByLocation();
        const skuRows = await this.listSkus();
        const skuMap = new Map(skuRows.map((item) => [item.id, item]));
        const map = new Map();
        for (const row of byLocation) {
            const current = map.get(row.skuId) ?? {
                skuId: row.skuId,
                skuCode: row.skuCode,
                totalQty: 0,
                activeLocations: new Set()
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
    async getSkuStocks(skuId) {
        await this.getSkuByIdOrThrow(skuId);
        const rows = await client_1.db
            .select({
            skuId: schema_1.skus.id,
            skuCode: schema_1.skus.skuCode,
            locationCode: schema_1.locations.locationCode,
            warehouseCode: schema_1.warehouses.code,
            qty: schema_1.skuLocationStocks.qty
        })
            .from(schema_1.skuLocationStocks)
            .innerJoin(schema_1.skus, (0, drizzle_orm_1.eq)(schema_1.skuLocationStocks.skuId, schema_1.skus.id))
            .innerJoin(schema_1.locations, (0, drizzle_orm_1.eq)(schema_1.skuLocationStocks.locationId, schema_1.locations.id))
            .innerJoin(schema_1.warehouses, (0, drizzle_orm_1.eq)(schema_1.locations.warehouseId, schema_1.warehouses.id))
            .where((0, drizzle_orm_1.eq)(schema_1.skuLocationStocks.skuId, skuId))
            .orderBy((0, drizzle_orm_1.asc)(schema_1.locations.locationCode));
        return rows.map((row) => ({
            skuId: row.skuId,
            skuCode: row.skuCode,
            locationCode: row.locationCode,
            warehouseCode: row.warehouseCode,
            qty: row.qty,
            status: this.stockStatus(row.qty)
        }));
    }
    async createInbound(payload, actor, ip) {
        if (!payload.skuId || !payload.locationId || !Number.isFinite(payload.qty) || payload.qty < 1) {
            throw new common_1.BadRequestException("Inbound payload tidak valid.");
        }
        const sku = await this.getSkuByIdOrThrow(payload.skuId);
        const location = await this.getLocationByIdOrThrow(payload.locationId);
        if (location.status !== "ACTIVE") {
            throw new common_1.ConflictException("Lokasi tujuan tidak aktif.");
        }
        const transactionCode = this.txCode("IN");
        await client_1.db.transaction(async (tx) => {
            await this.adjustStockByIds(tx, sku.id, location.id, payload.qty);
            const inserted = await tx
                .insert(schema_1.inventoryTransactions)
                .values({
                transactionCode,
                type: "INBOUND",
                status: "POSTED",
                note: payload.note,
                createdByUserId: this.actorUserId(actor.role),
                createdAt: new Date()
            })
                .returning({ id: schema_1.inventoryTransactions.id });
            await tx.insert(schema_1.inventoryTransactionLines).values({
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
    async createOutbound(payload, actor, ip) {
        if (!payload.lines?.length) {
            throw new common_1.BadRequestException("Outbound lines wajib diisi.");
        }
        const skuIds = [...new Set(payload.lines.map((line) => line.skuId))];
        const sourceCodes = [...new Set(payload.lines.map((line) => line.sourceLocationCode))];
        const skuRows = await client_1.db.select({ id: schema_1.skus.id, skuCode: schema_1.skus.skuCode }).from(schema_1.skus).where((0, drizzle_orm_1.inArray)(schema_1.skus.id, skuIds));
        const locationRows = await client_1.db
            .select({ id: schema_1.locations.id, locationCode: schema_1.locations.locationCode, status: schema_1.locations.status })
            .from(schema_1.locations)
            .where((0, drizzle_orm_1.inArray)(schema_1.locations.locationCode, sourceCodes));
        const skuMap = new Map(skuRows.map((row) => [row.id, row]));
        const locationMap = new Map(locationRows.map((row) => [row.locationCode, row]));
        for (const line of payload.lines) {
            if (!line.skuId || !line.sourceLocationCode || !Number.isFinite(line.qty) || line.qty < 1) {
                throw new common_1.BadRequestException("Line outbound tidak valid.");
            }
            const sku = skuMap.get(line.skuId);
            const location = locationMap.get(line.sourceLocationCode);
            if (!sku || !location) {
                throw new common_1.NotFoundException("SKU atau lokasi outbound tidak ditemukan.");
            }
            if (location.status !== "ACTIVE") {
                throw new common_1.ConflictException(`Lokasi ${line.sourceLocationCode} tidak aktif.`);
            }
        }
        const transactionCode = this.txCode("OUT");
        await client_1.db.transaction(async (tx) => {
            for (const line of payload.lines) {
                const location = locationMap.get(line.sourceLocationCode);
                await this.adjustStockByIds(tx, line.skuId, location.id, -line.qty);
            }
            const txRow = await tx
                .insert(schema_1.inventoryTransactions)
                .values({
                transactionCode,
                type: "OUTBOUND",
                status: "POSTED",
                note: payload.note,
                createdByUserId: this.actorUserId(actor.role),
                createdAt: new Date()
            })
                .returning({ id: schema_1.inventoryTransactions.id });
            for (const line of payload.lines) {
                const location = locationMap.get(line.sourceLocationCode);
                await tx.insert(schema_1.inventoryTransactionLines).values({
                    transactionId: txRow[0].id,
                    skuId: line.skuId,
                    sourceLocationId: location.id,
                    qty: line.qty,
                    createdAt: new Date()
                });
                await tx.insert(schema_1.pickingListItems).values({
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
    async createTransfer(payload, actor, ip) {
        if (!payload.skuId || !payload.sourceLocationCode || !payload.destinationLocationCode || !Number.isFinite(payload.qty) || payload.qty < 1) {
            throw new common_1.BadRequestException("Transfer payload tidak valid.");
        }
        if (payload.sourceLocationCode === payload.destinationLocationCode) {
            throw new common_1.BadRequestException("Source dan destination tidak boleh sama.");
        }
        const sku = await this.getSkuByIdOrThrow(payload.skuId);
        const source = await this.getLocationByCodeOrThrow(payload.sourceLocationCode);
        const destination = await this.getLocationByCodeOrThrow(payload.destinationLocationCode);
        if (source.status !== "ACTIVE" || destination.status !== "ACTIVE") {
            throw new common_1.ConflictException("Source/destination harus lokasi aktif.");
        }
        const transactionCode = this.txCode("TRF");
        await client_1.db.transaction(async (tx) => {
            await this.adjustStockByIds(tx, sku.id, source.id, -payload.qty);
            await this.adjustStockByIds(tx, sku.id, destination.id, payload.qty);
            const txRow = await tx
                .insert(schema_1.inventoryTransactions)
                .values({
                transactionCode,
                type: "TRANSFER",
                status: "POSTED",
                note: payload.note,
                createdByUserId: this.actorUserId(actor.role),
                createdAt: new Date()
            })
                .returning({ id: schema_1.inventoryTransactions.id });
            await tx.insert(schema_1.inventoryTransactionLines).values({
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
    async createAdjustmentRequest(payload, actor, ip) {
        if (!payload.skuCode || !payload.locationCode || !Number.isFinite(payload.requestedQty) || payload.requestedQty === 0 || !payload.reason?.trim()) {
            throw new common_1.BadRequestException("Payload adjustment tidak valid.");
        }
        const sku = await this.getSkuByCodeOrThrow(payload.skuCode);
        const location = await this.getLocationByCodeOrThrow(payload.locationCode);
        const code = this.txCode("ADJ");
        const inserted = await client_1.db
            .insert(schema_1.adjustmentApprovals)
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
            .returning({ id: schema_1.adjustmentApprovals.id, submittedAt: schema_1.adjustmentApprovals.submittedAt });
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
    async listAdjustmentRequests() {
        const rows = await client_1.db
            .select({
            id: schema_1.adjustmentApprovals.id,
            skuCode: schema_1.skus.skuCode,
            locationCode: schema_1.locations.locationCode,
            requestedQty: schema_1.adjustmentApprovals.requestedQty,
            reason: schema_1.adjustmentApprovals.reason,
            status: schema_1.adjustmentApprovals.status,
            submittedAt: schema_1.adjustmentApprovals.submittedAt
        })
            .from(schema_1.adjustmentApprovals)
            .innerJoin(schema_1.skus, (0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.skuId, schema_1.skus.id))
            .innerJoin(schema_1.locations, (0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.locationId, schema_1.locations.id))
            .where((0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.sourceType, "ADJUSTMENT"))
            .orderBy((0, drizzle_orm_1.desc)(schema_1.adjustmentApprovals.submittedAt));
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
    async listTransactions(type) {
        const normalizedType = this.normalizeTransactionType(type);
        const txRows = normalizedType
            ? await client_1.db
                .select({
                id: schema_1.inventoryTransactions.id,
                transactionCode: schema_1.inventoryTransactions.transactionCode,
                type: schema_1.inventoryTransactions.type,
                status: schema_1.inventoryTransactions.status,
                createdByName: schema_1.users.name,
                createdAt: schema_1.inventoryTransactions.createdAt
            })
                .from(schema_1.inventoryTransactions)
                .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.inventoryTransactions.createdByUserId, schema_1.users.id))
                .where((0, drizzle_orm_1.eq)(schema_1.inventoryTransactions.type, normalizedType))
                .orderBy((0, drizzle_orm_1.desc)(schema_1.inventoryTransactions.createdAt))
            : await client_1.db
                .select({
                id: schema_1.inventoryTransactions.id,
                transactionCode: schema_1.inventoryTransactions.transactionCode,
                type: schema_1.inventoryTransactions.type,
                status: schema_1.inventoryTransactions.status,
                createdByName: schema_1.users.name,
                createdAt: schema_1.inventoryTransactions.createdAt
            })
                .from(schema_1.inventoryTransactions)
                .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.inventoryTransactions.createdByUserId, schema_1.users.id))
                .orderBy((0, drizzle_orm_1.desc)(schema_1.inventoryTransactions.createdAt));
        if (txRows.length === 0) {
            return [];
        }
        const txIds = txRows.map((row) => row.id);
        const lineRows = await client_1.db
            .select({
            id: schema_1.inventoryTransactionLines.id,
            transactionId: schema_1.inventoryTransactionLines.transactionId,
            skuId: schema_1.inventoryTransactionLines.skuId,
            skuCode: schema_1.skus.skuCode,
            sourceLocationId: schema_1.inventoryTransactionLines.sourceLocationId,
            destinationLocationId: schema_1.inventoryTransactionLines.destinationLocationId,
            qty: schema_1.inventoryTransactionLines.qty
        })
            .from(schema_1.inventoryTransactionLines)
            .innerJoin(schema_1.skus, (0, drizzle_orm_1.eq)(schema_1.inventoryTransactionLines.skuId, schema_1.skus.id))
            .where((0, drizzle_orm_1.inArray)(schema_1.inventoryTransactionLines.transactionId, txIds));
        const locationIds = [
            ...new Set(lineRows
                .flatMap((line) => [line.sourceLocationId, line.destinationLocationId])
                .filter((value) => Boolean(value)))
        ];
        const locationRows = locationIds.length > 0
            ? await client_1.db.select({ id: schema_1.locations.id, code: schema_1.locations.locationCode }).from(schema_1.locations).where((0, drizzle_orm_1.inArray)(schema_1.locations.id, locationIds))
            : [];
        const locationCodeMap = new Map(locationRows.map((row) => [row.id, row.code]));
        const linesByTransaction = new Map();
        for (const line of lineRows) {
            const mapped = {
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
    async getTransactionById(id, role) {
        const all = await this.listTransactions();
        const found = all.find((item) => item.id === id);
        if (!found) {
            throw new common_1.NotFoundException("Transaction tidak ditemukan.");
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
        throw new common_1.ForbiddenException({
            message: "Role ini tidak memiliki akses ke transaksi tersebut.",
            code: "FORBIDDEN_TRANSACTIONS_SCOPE"
        });
    }
    async listPickingList() {
        const rows = await client_1.db
            .select({
            id: schema_1.pickingListItems.id,
            outboundCode: schema_1.inventoryTransactions.transactionCode,
            skuCode: schema_1.skus.skuCode,
            locationCode: schema_1.locations.locationCode,
            qty: schema_1.pickingListItems.qty,
            status: schema_1.pickingListItems.status
        })
            .from(schema_1.pickingListItems)
            .innerJoin(schema_1.inventoryTransactions, (0, drizzle_orm_1.eq)(schema_1.pickingListItems.outboundTransactionId, schema_1.inventoryTransactions.id))
            .innerJoin(schema_1.skus, (0, drizzle_orm_1.eq)(schema_1.pickingListItems.skuId, schema_1.skus.id))
            .innerJoin(schema_1.locations, (0, drizzle_orm_1.eq)(schema_1.pickingListItems.locationId, schema_1.locations.id))
            .orderBy((0, drizzle_orm_1.desc)(schema_1.pickingListItems.createdAt));
        return rows.map((row) => ({
            id: row.id,
            outboundCode: row.outboundCode,
            skuCode: row.skuCode,
            locationCode: row.locationCode,
            qty: row.qty,
            status: row.status
        }));
    }
    async createStockOpname(actor, ip) {
        const stockRows = await client_1.db
            .select({
            skuId: schema_1.skus.id,
            locationId: schema_1.locations.id,
            qty: schema_1.skuLocationStocks.qty
        })
            .from(schema_1.skuLocationStocks)
            .innerJoin(schema_1.skus, (0, drizzle_orm_1.eq)(schema_1.skuLocationStocks.skuId, schema_1.skus.id))
            .innerJoin(schema_1.locations, (0, drizzle_orm_1.eq)(schema_1.skuLocationStocks.locationId, schema_1.locations.id));
        const code = `SO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`;
        const inserted = await client_1.db
            .insert(schema_1.stockOpnameSessions)
            .values({
            code,
            status: "DRAFT",
            createdByUserId: this.actorUserId(actor.role),
            createdAt: new Date()
        })
            .returning({ id: schema_1.stockOpnameSessions.id });
        if (stockRows.length > 0) {
            await client_1.db.insert(schema_1.stockOpnameLines).values(stockRows.map((row) => ({
                sessionId: inserted[0].id,
                skuId: row.skuId,
                locationId: row.locationId,
                systemQty: row.qty,
                countedQty: row.qty,
                difference: 0,
                requiresApproval: false,
                reconciled: false,
                createdAt: new Date()
            })));
        }
        await this.recordAudit("Stock Opname", `Create session ${code}`, actor, ip);
        return this.getStockOpnameSession(inserted[0].id);
    }
    async listStockOpnameSessions() {
        return this.fetchStockOpnameSessions();
    }
    async getStockOpnameSession(id) {
        const rows = await this.fetchStockOpnameSessions([id]);
        if (!rows[0]) {
            throw new common_1.NotFoundException("Session stock opname tidak ditemukan.");
        }
        return rows[0];
    }
    async upsertStockOpnameLines(id, lines) {
        const session = await this.getStockOpnameSession(id);
        if (session.status === "CLOSED") {
            throw new common_1.ConflictException("Session sudah ditutup.");
        }
        for (const input of lines) {
            const sku = await this.getSkuByCodeOrThrow(input.skuCode);
            const location = await this.getLocationByCodeOrThrow(input.locationCode);
            const systemQty = await this.getStockQtyByIds(sku.id, location.id);
            const difference = input.countedQty - systemQty;
            await client_1.db
                .insert(schema_1.stockOpnameLines)
                .values({
                sessionId: id,
                skuId: sku.id,
                locationId: location.id,
                systemQty,
                countedQty: input.countedQty,
                difference,
                requiresApproval: Math.abs(difference) > domain_1.DISCREPANCY_APPROVAL_THRESHOLD,
                reconciled: false,
                createdAt: new Date()
            })
                .onConflictDoUpdate({
                target: [schema_1.stockOpnameLines.sessionId, schema_1.stockOpnameLines.skuId, schema_1.stockOpnameLines.locationId],
                set: {
                    systemQty,
                    countedQty: input.countedQty,
                    difference,
                    requiresApproval: Math.abs(difference) > domain_1.DISCREPANCY_APPROVAL_THRESHOLD,
                    reconciled: false
                }
            });
        }
        return this.getStockOpnameSession(id);
    }
    async submitStockOpname(id, actor, ip) {
        const session = await this.getStockOpnameSession(id);
        if (session.status === "CLOSED") {
            throw new common_1.ConflictException("Session sudah ditutup.");
        }
        await client_1.db.transaction(async (tx) => {
            await tx.update(schema_1.stockOpnameSessions).set({ status: "SUBMITTED", submittedAt: new Date() }).where((0, drizzle_orm_1.eq)(schema_1.stockOpnameSessions.id, id));
            const lineRows = await tx
                .select({
                id: schema_1.stockOpnameLines.id,
                skuId: schema_1.stockOpnameLines.skuId,
                locationId: schema_1.stockOpnameLines.locationId,
                skuCode: schema_1.skus.skuCode,
                locationCode: schema_1.locations.locationCode,
                difference: schema_1.stockOpnameLines.difference,
                requiresApproval: schema_1.stockOpnameLines.requiresApproval
            })
                .from(schema_1.stockOpnameLines)
                .innerJoin(schema_1.skus, (0, drizzle_orm_1.eq)(schema_1.stockOpnameLines.skuId, schema_1.skus.id))
                .innerJoin(schema_1.locations, (0, drizzle_orm_1.eq)(schema_1.stockOpnameLines.locationId, schema_1.locations.id))
                .where((0, drizzle_orm_1.eq)(schema_1.stockOpnameLines.sessionId, id));
            for (const line of lineRows) {
                if (line.difference === 0) {
                    await tx.update(schema_1.stockOpnameLines).set({ reconciled: true }).where((0, drizzle_orm_1.eq)(schema_1.stockOpnameLines.id, line.id));
                    continue;
                }
                if (line.requiresApproval) {
                    const existing = await tx
                        .select({ id: schema_1.adjustmentApprovals.id })
                        .from(schema_1.adjustmentApprovals)
                        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.sourceType, "STOCK_OPNAME"), (0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.stockOpnameLineId, line.id)))
                        .limit(1);
                    if (existing.length === 0) {
                        await tx.insert(schema_1.adjustmentApprovals).values({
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
                }
                else {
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
    async closeStockOpname(id, actor, ip) {
        const session = await this.getStockOpnameSession(id);
        const pending = await client_1.db
            .select({ count: (0, drizzle_orm_1.sql) `count(*)` })
            .from(schema_1.adjustmentApprovals)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.sourceType, "STOCK_OPNAME"), (0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.stockOpnameSessionId, id), (0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.status, "PENDING")));
        if (this.asNumber(pending[0]?.count) > 0) {
            throw new common_1.ConflictException("Masih ada approval pending untuk session ini.");
        }
        await client_1.db.transaction(async (tx) => {
            const lines = await tx
                .select({
                id: schema_1.stockOpnameLines.id,
                skuId: schema_1.stockOpnameLines.skuId,
                locationId: schema_1.stockOpnameLines.locationId,
                skuCode: schema_1.skus.skuCode,
                locationCode: schema_1.locations.locationCode,
                difference: schema_1.stockOpnameLines.difference,
                requiresApproval: schema_1.stockOpnameLines.requiresApproval,
                reconciled: schema_1.stockOpnameLines.reconciled
            })
                .from(schema_1.stockOpnameLines)
                .innerJoin(schema_1.skus, (0, drizzle_orm_1.eq)(schema_1.stockOpnameLines.skuId, schema_1.skus.id))
                .innerJoin(schema_1.locations, (0, drizzle_orm_1.eq)(schema_1.stockOpnameLines.locationId, schema_1.locations.id))
                .where((0, drizzle_orm_1.eq)(schema_1.stockOpnameLines.sessionId, id));
            for (const line of lines) {
                if (line.difference === 0 || line.reconciled) {
                    continue;
                }
                if (line.requiresApproval) {
                    const approved = await tx
                        .select({ id: schema_1.adjustmentApprovals.id })
                        .from(schema_1.adjustmentApprovals)
                        .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.sourceType, "STOCK_OPNAME"), (0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.stockOpnameLineId, line.id), (0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.status, "APPROVED")))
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
            await tx.update(schema_1.stockOpnameSessions).set({ status: "CLOSED", closedAt: new Date() }).where((0, drizzle_orm_1.eq)(schema_1.stockOpnameSessions.id, id));
        });
        await this.recordAudit("Stock Opname", `Close session ${session.code}`, actor, ip);
        return { status: "CLOSED" };
    }
    async listStockOpnameDiscrepancies(id) {
        const session = await this.getStockOpnameSession(id);
        return session.lines.filter((line) => line.difference !== 0);
    }
    async listApprovals(options) {
        const { offset, limit } = this.normalizePagination(options);
        const rows = await client_1.db
            .select({
            id: schema_1.adjustmentApprovals.id,
            sourceType: schema_1.adjustmentApprovals.sourceType,
            sourceCode: schema_1.adjustmentApprovals.sourceCode,
            skuCode: schema_1.skus.skuCode,
            locationCode: schema_1.locations.locationCode,
            discrepancy: schema_1.adjustmentApprovals.discrepancy,
            requestedBy: schema_1.users.name,
            submittedAt: schema_1.adjustmentApprovals.submittedAt,
            status: schema_1.adjustmentApprovals.status,
            sessionId: schema_1.adjustmentApprovals.stockOpnameSessionId,
            lineId: schema_1.adjustmentApprovals.stockOpnameLineId
        })
            .from(schema_1.adjustmentApprovals)
            .leftJoin(schema_1.skus, (0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.skuId, schema_1.skus.id))
            .leftJoin(schema_1.locations, (0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.locationId, schema_1.locations.id))
            .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.requestedByUserId, schema_1.users.id))
            .orderBy((0, drizzle_orm_1.desc)(schema_1.adjustmentApprovals.submittedAt))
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
    async getApprovalById(id) {
        const approvals = await this.listApprovals();
        const found = approvals.find((item) => item.id === id);
        if (!found) {
            throw new common_1.NotFoundException("Approval tidak ditemukan.");
        }
        return found;
    }
    async approve(id, actor, ip) {
        const approval = await this.getApprovalRecordOrThrow(id);
        if (approval.status !== "PENDING") {
            return { status: approval.status };
        }
        await client_1.db.transaction(async (tx) => {
            let linkedTransactionId = null;
            if (approval.sourceType === "STOCK_OPNAME") {
                if (!approval.stockOpnameLineId || !approval.skuId || !approval.locationId) {
                    throw new common_1.BadRequestException("Approval stock opname tidak lengkap.");
                }
                const line = await tx
                    .select({
                    difference: schema_1.stockOpnameLines.difference,
                    skuCode: schema_1.skus.skuCode,
                    locationCode: schema_1.locations.locationCode
                })
                    .from(schema_1.stockOpnameLines)
                    .innerJoin(schema_1.skus, (0, drizzle_orm_1.eq)(schema_1.stockOpnameLines.skuId, schema_1.skus.id))
                    .innerJoin(schema_1.locations, (0, drizzle_orm_1.eq)(schema_1.stockOpnameLines.locationId, schema_1.locations.id))
                    .where((0, drizzle_orm_1.eq)(schema_1.stockOpnameLines.id, approval.stockOpnameLineId))
                    .limit(1);
                if (line.length === 0) {
                    throw new common_1.NotFoundException("Line stock opname tidak ditemukan.");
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
                    throw new common_1.BadRequestException("Approval adjustment tidak lengkap.");
                }
                const sku = await tx.select({ skuCode: schema_1.skus.skuCode }).from(schema_1.skus).where((0, drizzle_orm_1.eq)(schema_1.skus.id, approval.skuId)).limit(1);
                const location = await tx.select({ locationCode: schema_1.locations.locationCode }).from(schema_1.locations).where((0, drizzle_orm_1.eq)(schema_1.locations.id, approval.locationId)).limit(1);
                if (sku.length === 0 || location.length === 0) {
                    throw new common_1.NotFoundException("SKU/lokasi adjustment tidak ditemukan.");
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
                .update(schema_1.adjustmentApprovals)
                .set({
                status: "APPROVED",
                reviewedByUserId: this.actorUserId(actor.role),
                reviewedAt: new Date(),
                transactionId: linkedTransactionId
            })
                .where((0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.id, id));
        });
        await this.recordAudit("Approval", `Approve ${id}`, actor, ip);
        return { status: "APPROVED" };
    }
    async reject(id, actor, ip) {
        const approval = await this.getApprovalRecordOrThrow(id);
        if (approval.status !== "PENDING") {
            return { status: approval.status };
        }
        await client_1.db
            .update(schema_1.adjustmentApprovals)
            .set({
            status: "REJECTED",
            reviewedByUserId: this.actorUserId(actor.role),
            reviewedAt: new Date()
        })
            .where((0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.id, id));
        await this.recordAudit("Approval", `Reject ${id}`, actor, ip);
        return { status: "REJECTED" };
    }
    async dashboardSummary(role) {
        const [skuCount] = await client_1.db.select({ count: (0, drizzle_orm_1.sql) `count(*)` }).from(schema_1.skus);
        const [stockTotal] = await client_1.db.select({ total: (0, drizzle_orm_1.sql) `coalesce(sum(${schema_1.skuLocationStocks.qty}), 0)` }).from(schema_1.skuLocationStocks);
        const [pendingApprovals] = await client_1.db.select({ count: (0, drizzle_orm_1.sql) `count(*)` }).from(schema_1.adjustmentApprovals).where((0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.status, "PENDING"));
        const [openPicking] = await client_1.db.select({ count: (0, drizzle_orm_1.sql) `count(*)` }).from(schema_1.pickingListItems).where((0, drizzle_orm_1.eq)(schema_1.pickingListItems.status, "OPEN"));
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
            const [inboundCount] = await client_1.db.select({ count: (0, drizzle_orm_1.sql) `count(*)` }).from(schema_1.inventoryTransactions).where((0, drizzle_orm_1.eq)(schema_1.inventoryTransactions.type, "INBOUND"));
            return [
                { key: "inbound", label: "Inbound Posted", value: `${this.asNumber(inboundCount?.count)}`, delta: "riwayat", tone: "good" },
                { key: "sku", label: "SKU Tersedia", value: `${totalSkus}`, delta: "lookup", tone: "neutral" }
            ];
        }
        if (role === "GUDANG") {
            const [transferCount] = await client_1.db.select({ count: (0, drizzle_orm_1.sql) `count(*)` }).from(schema_1.inventoryTransactions).where((0, drizzle_orm_1.eq)(schema_1.inventoryTransactions.type, "TRANSFER"));
            return [
                { key: "transfer", label: "Transfer Posted", value: `${this.asNumber(transferCount?.count)}`, delta: "flow", tone: "good" },
                { key: "stock", label: "Total Unit", value: `${totalStock}`, delta: "snapshot", tone: "neutral" },
                { key: "discrepancy", label: "Discrepancy Besar", value: `${approvalCount}`, delta: "approval queue", tone: approvalCount > 0 ? "warn" : "neutral" }
            ];
        }
        const [outboundCount] = await client_1.db.select({ count: (0, drizzle_orm_1.sql) `count(*)` }).from(schema_1.inventoryTransactions).where((0, drizzle_orm_1.eq)(schema_1.inventoryTransactions.type, "OUTBOUND"));
        return [
            { key: "outbound", label: "Outbound Posted", value: `${this.asNumber(outboundCount?.count)}`, delta: "riwayat", tone: "good" },
            { key: "picking", label: "Picking Open", value: `${pickingCount}`, delta: "harus diproses", tone: pickingCount > 0 ? "warn" : "neutral" }
        ];
    }
    async dashboardFastMoving() {
        const rows = await client_1.db
            .select({
            skuCode: schema_1.skus.skuCode,
            movedQty: (0, drizzle_orm_1.sql) `coalesce(sum(${schema_1.inventoryTransactionLines.qty}), 0)`
        })
            .from(schema_1.inventoryTransactionLines)
            .innerJoin(schema_1.skus, (0, drizzle_orm_1.eq)(schema_1.inventoryTransactionLines.skuId, schema_1.skus.id))
            .innerJoin(schema_1.inventoryTransactions, (0, drizzle_orm_1.eq)(schema_1.inventoryTransactionLines.transactionId, schema_1.inventoryTransactions.id))
            .where((0, drizzle_orm_1.eq)(schema_1.inventoryTransactions.type, "OUTBOUND"))
            .groupBy(schema_1.skus.skuCode)
            .orderBy((0, drizzle_orm_1.desc)((0, drizzle_orm_1.sql) `coalesce(sum(${schema_1.inventoryTransactionLines.qty}), 0)`))
            .limit(5);
        return rows.map((row) => ({ skuCode: row.skuCode, movedQty: this.asNumber(row.movedQty) }));
    }
    async dashboardSlowMoving() {
        const fast = await this.dashboardFastMoving();
        const fastSet = new Set(fast.map((item) => item.skuCode));
        const allSkus = await client_1.db.select({ skuCode: schema_1.skus.skuCode }).from(schema_1.skus).orderBy((0, drizzle_orm_1.asc)(schema_1.skus.skuCode));
        return allSkus
            .filter((item) => !fastSet.has(item.skuCode))
            .slice(0, 5)
            .map((item) => ({ skuCode: item.skuCode, movedQty: 0 }));
    }
    async reportsInventoryMovement() {
        const [countRow] = await client_1.db.select({ count: (0, drizzle_orm_1.sql) `count(*)` }).from(schema_1.inventoryTransactions);
        return [
            {
                id: this.id("rep"),
                reportType: "INVENTORY_MOVEMENT",
                generatedAt: this.nowString(),
                summary: `Total transaksi inventaris: ${this.asNumber(countRow?.count)}`
            }
        ];
    }
    async reportsStockDiscrepancies() {
        const [pendingRow] = await client_1.db.select({ count: (0, drizzle_orm_1.sql) `count(*)` }).from(schema_1.adjustmentApprovals).where((0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.status, "PENDING"));
        return [
            {
                id: this.id("rep"),
                reportType: "STOCK_DISCREPANCY",
                generatedAt: this.nowString(),
                summary: `Discrepancy pending approval: ${this.asNumber(pendingRow?.count)}`
            }
        ];
    }
    async reportsLocationStocks() {
        const [activeLocations] = await client_1.db.select({ count: (0, drizzle_orm_1.sql) `count(*)` }).from(schema_1.locations).where((0, drizzle_orm_1.eq)(schema_1.locations.status, "ACTIVE"));
        return [
            {
                id: this.id("rep"),
                reportType: "LOCATION_STOCKS",
                generatedAt: this.nowString(),
                summary: `Lokasi aktif: ${this.asNumber(activeLocations?.count)}`
            }
        ];
    }
    async listAuditLogs(options) {
        const { offset, limit } = this.normalizePagination(options);
        const rows = await client_1.db
            .select({
            id: schema_1.auditLogs.id,
            module: schema_1.auditLogs.module,
            action: schema_1.auditLogs.action,
            actorName: schema_1.auditLogs.actorName,
            ip: schema_1.auditLogs.ip,
            createdAt: schema_1.auditLogs.createdAt
        })
            .from(schema_1.auditLogs)
            .orderBy((0, drizzle_orm_1.desc)(schema_1.auditLogs.createdAt))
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
    async getAuditLogById(id) {
        const rows = await client_1.db
            .select({
            id: schema_1.auditLogs.id,
            module: schema_1.auditLogs.module,
            action: schema_1.auditLogs.action,
            actorName: schema_1.auditLogs.actorName,
            ip: schema_1.auditLogs.ip,
            createdAt: schema_1.auditLogs.createdAt
        })
            .from(schema_1.auditLogs)
            .where((0, drizzle_orm_1.eq)(schema_1.auditLogs.id, id))
            .limit(1);
        if (!rows[0]) {
            throw new common_1.NotFoundException("Audit log tidak ditemukan.");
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
    async fetchStockOpnameSessions(sessionIds) {
        const sessionRows = sessionIds && sessionIds.length > 0
            ? await client_1.db
                .select({
                id: schema_1.stockOpnameSessions.id,
                code: schema_1.stockOpnameSessions.code,
                status: schema_1.stockOpnameSessions.status,
                createdBy: schema_1.users.name,
                createdAt: schema_1.stockOpnameSessions.createdAt
            })
                .from(schema_1.stockOpnameSessions)
                .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.stockOpnameSessions.createdByUserId, schema_1.users.id))
                .where((0, drizzle_orm_1.inArray)(schema_1.stockOpnameSessions.id, sessionIds))
                .orderBy((0, drizzle_orm_1.desc)(schema_1.stockOpnameSessions.createdAt))
            : await client_1.db
                .select({
                id: schema_1.stockOpnameSessions.id,
                code: schema_1.stockOpnameSessions.code,
                status: schema_1.stockOpnameSessions.status,
                createdBy: schema_1.users.name,
                createdAt: schema_1.stockOpnameSessions.createdAt
            })
                .from(schema_1.stockOpnameSessions)
                .leftJoin(schema_1.users, (0, drizzle_orm_1.eq)(schema_1.stockOpnameSessions.createdByUserId, schema_1.users.id))
                .orderBy((0, drizzle_orm_1.desc)(schema_1.stockOpnameSessions.createdAt));
        if (sessionRows.length === 0) {
            return [];
        }
        const ids = sessionRows.map((row) => row.id);
        const lineRows = await client_1.db
            .select({
            sessionId: schema_1.stockOpnameLines.sessionId,
            skuCode: schema_1.skus.skuCode,
            locationCode: schema_1.locations.locationCode,
            systemQty: schema_1.stockOpnameLines.systemQty,
            countedQty: schema_1.stockOpnameLines.countedQty,
            difference: schema_1.stockOpnameLines.difference,
            requiresApproval: schema_1.stockOpnameLines.requiresApproval,
            reconciled: schema_1.stockOpnameLines.reconciled
        })
            .from(schema_1.stockOpnameLines)
            .innerJoin(schema_1.skus, (0, drizzle_orm_1.eq)(schema_1.stockOpnameLines.skuId, schema_1.skus.id))
            .innerJoin(schema_1.locations, (0, drizzle_orm_1.eq)(schema_1.stockOpnameLines.locationId, schema_1.locations.id))
            .where((0, drizzle_orm_1.inArray)(schema_1.stockOpnameLines.sessionId, ids))
            .orderBy((0, drizzle_orm_1.asc)(schema_1.skus.skuCode), (0, drizzle_orm_1.asc)(schema_1.locations.locationCode));
        const lineMap = new Map();
        for (const line of lineRows) {
            const mapped = {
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
    async getVariantByIdOrThrow(id) {
        const rows = await client_1.db
            .select({
            id: schema_1.productVariants.id,
            productId: schema_1.products.id,
            productName: schema_1.products.name,
            variantName: schema_1.productVariants.variantName,
            size: schema_1.productVariants.size,
            color: schema_1.productVariants.color,
            skuId: schema_1.skus.id,
            skuCode: schema_1.skus.skuCode,
            unit: schema_1.skus.unit
        })
            .from(schema_1.productVariants)
            .innerJoin(schema_1.products, (0, drizzle_orm_1.eq)(schema_1.productVariants.productId, schema_1.products.id))
            .leftJoin(schema_1.skus, (0, drizzle_orm_1.eq)(schema_1.skus.variantId, schema_1.productVariants.id))
            .where((0, drizzle_orm_1.eq)(schema_1.productVariants.id, id))
            .limit(1);
        if (!rows[0]) {
            throw new common_1.NotFoundException("Variant tidak ditemukan.");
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
    async getLocationItemByIdOrThrow(id) {
        const rows = await client_1.db
            .select({
            id: schema_1.locations.id,
            warehouseId: schema_1.locations.warehouseId,
            warehouseCode: schema_1.warehouses.code,
            locationCode: schema_1.locations.locationCode,
            status: schema_1.locations.status,
            capacity: schema_1.locations.capacity
        })
            .from(schema_1.locations)
            .innerJoin(schema_1.warehouses, (0, drizzle_orm_1.eq)(schema_1.locations.warehouseId, schema_1.warehouses.id))
            .where((0, drizzle_orm_1.eq)(schema_1.locations.id, id))
            .limit(1);
        if (!rows[0]) {
            throw new common_1.NotFoundException("Lokasi tidak ditemukan.");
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
    async getUserItemByIdOrThrow(id) {
        const rows = await client_1.db
            .select({
            id: schema_1.users.id,
            name: schema_1.users.name,
            email: schema_1.users.email,
            roleCode: schema_1.roles.code,
            status: schema_1.users.status
        })
            .from(schema_1.users)
            .leftJoin(schema_1.roles, (0, drizzle_orm_1.eq)(schema_1.users.defaultRoleId, schema_1.roles.id))
            .where((0, drizzle_orm_1.eq)(schema_1.users.id, id))
            .limit(1);
        if (!rows[0]) {
            throw new common_1.NotFoundException("User tidak ditemukan.");
        }
        return {
            id: rows[0].id,
            name: rows[0].name,
            email: rows[0].email,
            role: this.coerceRole(rows[0].roleCode),
            status: rows[0].status
        };
    }
    async getRoleIdOrThrow(code) {
        const rows = await client_1.db.select({ id: schema_1.roles.id }).from(schema_1.roles).where((0, drizzle_orm_1.eq)(schema_1.roles.code, code)).limit(1);
        if (!rows[0]) {
            throw new common_1.NotFoundException(`Role ${code} tidak ditemukan.`);
        }
        return rows[0].id;
    }
    async getApprovalRecordOrThrow(id) {
        const rows = await client_1.db
            .select({
            id: schema_1.adjustmentApprovals.id,
            sourceType: schema_1.adjustmentApprovals.sourceType,
            sourceCode: schema_1.adjustmentApprovals.sourceCode,
            stockOpnameSessionId: schema_1.adjustmentApprovals.stockOpnameSessionId,
            stockOpnameLineId: schema_1.adjustmentApprovals.stockOpnameLineId,
            skuId: schema_1.adjustmentApprovals.skuId,
            locationId: schema_1.adjustmentApprovals.locationId,
            requestedQty: schema_1.adjustmentApprovals.requestedQty,
            status: schema_1.adjustmentApprovals.status
        })
            .from(schema_1.adjustmentApprovals)
            .where((0, drizzle_orm_1.eq)(schema_1.adjustmentApprovals.id, id))
            .limit(1);
        if (!rows[0]) {
            throw new common_1.NotFoundException("Approval tidak ditemukan.");
        }
        return rows[0];
    }
    async getSkuByIdOrThrow(id) {
        const rows = await client_1.db
            .select({
            id: schema_1.skus.id,
            skuCode: schema_1.skus.skuCode,
            productName: schema_1.products.name,
            variantName: schema_1.productVariants.variantName
        })
            .from(schema_1.skus)
            .innerJoin(schema_1.productVariants, (0, drizzle_orm_1.eq)(schema_1.skus.variantId, schema_1.productVariants.id))
            .innerJoin(schema_1.products, (0, drizzle_orm_1.eq)(schema_1.productVariants.productId, schema_1.products.id))
            .where((0, drizzle_orm_1.eq)(schema_1.skus.id, id))
            .limit(1);
        if (!rows[0]) {
            throw new common_1.NotFoundException(`SKU ${id} tidak ditemukan.`);
        }
        return rows[0];
    }
    async getSkuByCodeOrThrow(code) {
        const rows = await client_1.db
            .select({
            id: schema_1.skus.id,
            skuCode: schema_1.skus.skuCode,
            productName: schema_1.products.name,
            variantName: schema_1.productVariants.variantName
        })
            .from(schema_1.skus)
            .innerJoin(schema_1.productVariants, (0, drizzle_orm_1.eq)(schema_1.skus.variantId, schema_1.productVariants.id))
            .innerJoin(schema_1.products, (0, drizzle_orm_1.eq)(schema_1.productVariants.productId, schema_1.products.id))
            .where((0, drizzle_orm_1.eq)(schema_1.skus.skuCode, code))
            .limit(1);
        if (!rows[0]) {
            throw new common_1.NotFoundException(`SKU ${code} tidak ditemukan.`);
        }
        return rows[0];
    }
    async getLocationByIdOrThrow(id) {
        const rows = await client_1.db
            .select({
            id: schema_1.locations.id,
            warehouseId: schema_1.locations.warehouseId,
            warehouseCode: schema_1.warehouses.code,
            locationCode: schema_1.locations.locationCode,
            status: schema_1.locations.status
        })
            .from(schema_1.locations)
            .innerJoin(schema_1.warehouses, (0, drizzle_orm_1.eq)(schema_1.locations.warehouseId, schema_1.warehouses.id))
            .where((0, drizzle_orm_1.eq)(schema_1.locations.id, id))
            .limit(1);
        if (!rows[0]) {
            throw new common_1.NotFoundException(`Location ${id} tidak ditemukan.`);
        }
        return rows[0];
    }
    async getLocationByCodeOrThrow(code) {
        const rows = await client_1.db
            .select({
            id: schema_1.locations.id,
            warehouseId: schema_1.locations.warehouseId,
            warehouseCode: schema_1.warehouses.code,
            locationCode: schema_1.locations.locationCode,
            status: schema_1.locations.status
        })
            .from(schema_1.locations)
            .innerJoin(schema_1.warehouses, (0, drizzle_orm_1.eq)(schema_1.locations.warehouseId, schema_1.warehouses.id))
            .where((0, drizzle_orm_1.eq)(schema_1.locations.locationCode, code))
            .limit(1);
        if (!rows[0]) {
            throw new common_1.NotFoundException(`Location ${code} tidak ditemukan.`);
        }
        return rows[0];
    }
    async getStockQtyByIds(skuId, locationId) {
        const rows = await client_1.db
            .select({ qty: schema_1.skuLocationStocks.qty })
            .from(schema_1.skuLocationStocks)
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.skuLocationStocks.skuId, skuId), (0, drizzle_orm_1.eq)(schema_1.skuLocationStocks.locationId, locationId)))
            .limit(1);
        return rows[0]?.qty ?? 0;
    }
    async adjustStockByIds(tx, skuId, locationId, deltaQty) {
        if (!Number.isInteger(deltaQty) || deltaQty === 0) {
            return;
        }
        if (deltaQty > 0) {
            await tx
                .insert(schema_1.skuLocationStocks)
                .values({
                skuId,
                locationId,
                qty: deltaQty,
                updatedAt: new Date()
            })
                .onConflictDoUpdate({
                target: [schema_1.skuLocationStocks.skuId, schema_1.skuLocationStocks.locationId],
                set: {
                    qty: (0, drizzle_orm_1.sql) `${schema_1.skuLocationStocks.qty} + ${deltaQty}`,
                    updatedAt: new Date()
                }
            });
            return;
        }
        const updated = await tx
            .update(schema_1.skuLocationStocks)
            .set({
            qty: (0, drizzle_orm_1.sql) `${schema_1.skuLocationStocks.qty} + ${deltaQty}`,
            updatedAt: new Date()
        })
            .where((0, drizzle_orm_1.and)((0, drizzle_orm_1.eq)(schema_1.skuLocationStocks.skuId, skuId), (0, drizzle_orm_1.eq)(schema_1.skuLocationStocks.locationId, locationId), (0, drizzle_orm_1.sql) `${schema_1.skuLocationStocks.qty} + ${deltaQty} >= 0`))
            .returning({ qty: schema_1.skuLocationStocks.qty });
        if (updated.length === 0) {
            throw new common_1.ConflictException("Stok source tidak cukup.");
        }
    }
    async reconcileLine(tx, params) {
        if (params.difference === 0) {
            if (params.lineId) {
                await tx.update(schema_1.stockOpnameLines).set({ reconciled: true }).where((0, drizzle_orm_1.eq)(schema_1.stockOpnameLines.id, params.lineId));
            }
            return { transactionId: `${params.codePrefix}-NOOP` };
        }
        await this.adjustStockByIds(tx, params.skuId, params.locationId, params.difference);
        if (params.lineId) {
            await tx.update(schema_1.stockOpnameLines).set({ reconciled: true }).where((0, drizzle_orm_1.eq)(schema_1.stockOpnameLines.id, params.lineId));
        }
        const txCode = this.txCode(params.codePrefix);
        const inserted = await tx
            .insert(schema_1.inventoryTransactions)
            .values({
            transactionCode: txCode,
            type: params.transactionType,
            status: "POSTED",
            note: `${params.sourceCode} ${params.skuCode} ${params.locationCode}`,
            createdByUserId: this.actorUserId(params.actor.role),
            createdAt: new Date()
        })
            .returning({ id: schema_1.inventoryTransactions.id });
        await tx.insert(schema_1.inventoryTransactionLines).values({
            transactionId: inserted[0].id,
            skuId: params.skuId,
            sourceLocationId: params.difference < 0 ? params.locationId : null,
            destinationLocationId: params.difference > 0 ? params.locationId : null,
            qty: Math.abs(params.difference),
            createdAt: new Date()
        });
        return { transactionId: inserted[0].id };
    }
    async recordAudit(module, action, actor, ip) {
        await client_1.db.insert(schema_1.auditLogs).values({
            module,
            action,
            actorUserId: this.actorUserId(actor.role),
            actorName: actor.name,
            ip,
            createdAt: new Date()
        });
    }
    actorUserId(role) {
        return this.roleUserCache.get(role)?.id ?? null;
    }
    issueSession(actor) {
        const token = (0, crypto_1.randomUUID)();
        const ttl = Number.isFinite(this.sessionTtlMs) && this.sessionTtlMs > 0 ? this.sessionTtlMs : 28_800_000;
        this.sessions.set(token, {
            actor,
            expiresAt: Date.now() + ttl
        });
        return token;
    }
    resolveSessionOrThrow(token) {
        const session = this.sessions.get(token);
        if (!session) {
            throw new common_1.UnauthorizedException({
                message: "Sesi tidak valid atau sudah berakhir.",
                code: "UNAUTHORIZED"
            });
        }
        if (session.expiresAt <= Date.now()) {
            this.sessions.delete(token);
            throw new common_1.UnauthorizedException({
                message: "Sesi tidak valid atau sudah berakhir.",
                code: "UNAUTHORIZED"
            });
        }
        return session.actor;
    }
    normalizeTransactionType(type) {
        if (!type) {
            return undefined;
        }
        const normalized = type.toUpperCase();
        if (normalized === "INBOUND" || normalized === "OUTBOUND" || normalized === "TRANSFER" || normalized === "ADJUSTMENT" || normalized === "RECONCILIATION") {
            return normalized;
        }
        return undefined;
    }
    normalizePagination(options) {
        const rawOffset = options?.offset;
        const rawLimit = options?.limit;
        const offset = typeof rawOffset === "number" && Number.isFinite(rawOffset) && rawOffset >= 0 ? Math.floor(rawOffset) : 0;
        const limitBase = typeof rawLimit === "number" && Number.isFinite(rawLimit) ? Math.floor(rawLimit) : 100;
        const limit = Math.max(1, Math.min(200, limitBase));
        return { offset, limit };
    }
    stockStatus(qty) {
        if (qty >= 100) {
            return "READY";
        }
        if (qty >= 40) {
            return "LOW";
        }
        return "CRITICAL";
    }
    coerceRole(value) {
        if (value === "SUPER_ADMIN" || value === "PRODUKSI" || value === "GUDANG" || value === "DISTRIBUSI") {
            return value;
        }
        return "SUPER_ADMIN";
    }
    formatTimestamp(value) {
        if (!value) {
            return this.nowString();
        }
        const date = value instanceof Date ? value : new Date(value);
        if (Number.isNaN(date.getTime())) {
            return this.nowString();
        }
        return date.toISOString().replace("T", " ").slice(0, 16);
    }
    nowString() {
        return new Date().toISOString().replace("T", " ").slice(0, 16);
    }
    id(prefix) {
        return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    }
    txCode(prefix) {
        return `${prefix}-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`;
    }
    asNumber(value) {
        const parsed = Number(value ?? 0);
        return Number.isNaN(parsed) ? 0 : parsed;
    }
    isUniqueViolation(error) {
        const code = error?.code;
        return code === "23505";
    }
    isForeignKeyViolation(error) {
        const code = error?.code;
        return code === "23503";
    }
    async refreshRoleUserCache() {
        const rows = await client_1.db
            .select({
            id: schema_1.users.id,
            name: schema_1.users.name,
            email: schema_1.users.email,
            roleCode: schema_1.roles.code
        })
            .from(schema_1.users)
            .leftJoin(schema_1.roles, (0, drizzle_orm_1.eq)(schema_1.users.defaultRoleId, schema_1.roles.id));
        this.roleUserCache.clear();
        for (const row of rows) {
            const role = this.coerceRole(row.roleCode);
            if (!this.roleUserCache.has(role)) {
                this.roleUserCache.set(role, { id: row.id, name: row.name, email: row.email });
            }
        }
    }
    async refreshRolePermissionCache() {
        const rows = await client_1.db
            .select({
            roleCode: schema_1.roles.code,
            permissionCode: schema_1.permissions.code
        })
            .from(schema_1.rolePermissions)
            .innerJoin(schema_1.roles, (0, drizzle_orm_1.eq)(schema_1.rolePermissions.roleId, schema_1.roles.id))
            .innerJoin(schema_1.permissions, (0, drizzle_orm_1.eq)(schema_1.rolePermissions.permissionId, schema_1.permissions.id));
        this.rolePermissionCache.clear();
        for (const role of Object.keys(domain_1.ROLE_PERMISSIONS)) {
            this.rolePermissionCache.set(role, []);
        }
        for (const row of rows) {
            const role = this.coerceRole(row.roleCode);
            const current = this.rolePermissionCache.get(role) ?? [];
            const permission = row.permissionCode;
            if (!current.includes(permission)) {
                current.push(permission);
            }
            this.rolePermissionCache.set(role, current);
        }
    }
    async countRows(table) {
        const rows = await client_1.db.select({ count: (0, drizzle_orm_1.sql) `count(*)` }).from(table);
        return this.asNumber(rows[0]?.count);
    }
    async seedIfNeeded() {
        const roleCount = await this.countRows(schema_1.roles);
        if (roleCount === 0) {
            await client_1.db.insert(schema_1.roles).values(ROLE_SEED.map((item) => ({
                code: item.code,
                name: item.name,
                description: item.description,
                createdAt: new Date(),
                updatedAt: new Date()
            })));
            this.logger.log("Seeded roles.");
        }
        const permissionCodes = Array.from(new Set(Object.values(domain_1.ROLE_PERMISSIONS).flat()));
        const permissionCount = await this.countRows(schema_1.permissions);
        if (permissionCount === 0) {
            await client_1.db.insert(schema_1.permissions).values(permissionCodes.map((code) => ({
                code,
                name: code,
                description: `Permission ${code}`,
                createdAt: new Date()
            })));
            this.logger.log("Seeded permissions.");
        }
        const roleRows = await client_1.db.select({ id: schema_1.roles.id, code: schema_1.roles.code }).from(schema_1.roles);
        const permissionRows = await client_1.db.select({ id: schema_1.permissions.id, code: schema_1.permissions.code }).from(schema_1.permissions);
        const roleIdByCode = new Map(roleRows.map((item) => [this.coerceRole(item.code), item.id]));
        const permissionIdByCode = new Map(permissionRows.map((item) => [item.code, item.id]));
        const rolePermissionCount = await this.countRows(schema_1.rolePermissions);
        if (rolePermissionCount === 0) {
            const values = [];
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
                    values.push({ roleId, permissionId, createdAt: new Date() });
                }
            }
            if (values.length > 0) {
                await client_1.db.insert(schema_1.rolePermissions).values(values);
            }
            this.logger.log("Seeded role-permissions.");
        }
        const userCount = await this.countRows(schema_1.users);
        if (userCount === 0) {
            const defaultPassword = process.env.DB_DEFAULT_USER_PASSWORD ?? "Admin123!";
            const defaultPasswordHash = await (0, bcryptjs_1.hash)(defaultPassword, 10);
            const insertedUsers = await client_1.db
                .insert(schema_1.users)
                .values([
                {
                    name: "Nero Admin",
                    email: "nero@factory.local",
                    passwordHash: defaultPasswordHash,
                    status: "ACTIVE",
                    defaultRoleId: roleIdByCode.get("SUPER_ADMIN"),
                    createdAt: new Date(),
                    updatedAt: new Date()
                },
                {
                    name: "Rina Produksi",
                    email: "rina@factory.local",
                    passwordHash: defaultPasswordHash,
                    status: "ACTIVE",
                    defaultRoleId: roleIdByCode.get("PRODUKSI"),
                    createdAt: new Date(),
                    updatedAt: new Date()
                },
                {
                    name: "Budi Gudang",
                    email: "budi@factory.local",
                    passwordHash: defaultPasswordHash,
                    status: "ACTIVE",
                    defaultRoleId: roleIdByCode.get("GUDANG"),
                    createdAt: new Date(),
                    updatedAt: new Date()
                },
                {
                    name: "Dimas Distribusi",
                    email: "dimas@factory.local",
                    passwordHash: defaultPasswordHash,
                    status: "ACTIVE",
                    defaultRoleId: roleIdByCode.get("DISTRIBUSI"),
                    createdAt: new Date(),
                    updatedAt: new Date()
                }
            ])
                .returning({ id: schema_1.users.id, defaultRoleId: schema_1.users.defaultRoleId });
            await client_1.db.insert(schema_1.userRoles).values(insertedUsers.map((item) => ({
                userId: item.id,
                roleId: item.defaultRoleId,
                createdAt: new Date()
            })));
            this.logger.log("Seeded users.");
        }
        const seedMode = (process.env.DB_SEED_MODE ?? "full").toLowerCase();
        if (seedMode !== "full") {
            this.logger.log(`DB_SEED_MODE=${seedMode}. Skip demo domain seed.`);
            return;
        }
        if ((await this.countRows(schema_1.products)) === 0) {
            await client_1.db.insert(schema_1.products).values([
                { name: "T-Shirt Basic", category: "Top", isActive: true, createdAt: new Date(), updatedAt: new Date() },
                { name: "Hoodie Urban", category: "Outer", isActive: true, createdAt: new Date(), updatedAt: new Date() },
                { name: "Jacket Utility", category: "Outer", isActive: true, createdAt: new Date(), updatedAt: new Date() },
                { name: "Polo Office", category: "Top", isActive: false, createdAt: new Date(), updatedAt: new Date() }
            ]);
        }
        if ((await this.countRows(schema_1.productVariants)) === 0) {
            const productRows = await client_1.db.select({ id: schema_1.products.id, name: schema_1.products.name }).from(schema_1.products);
            const productMap = new Map(productRows.map((item) => [item.name, item.id]));
            await client_1.db.insert(schema_1.productVariants).values([
                { productId: productMap.get("T-Shirt Basic"), variantName: "Black/M", size: "M", color: "Black", createdAt: new Date(), updatedAt: new Date() },
                { productId: productMap.get("T-Shirt Basic"), variantName: "White/L", size: "L", color: "White", createdAt: new Date(), updatedAt: new Date() },
                { productId: productMap.get("Hoodie Urban"), variantName: "Navy/XL", size: "XL", color: "Navy", createdAt: new Date(), updatedAt: new Date() },
                { productId: productMap.get("Jacket Utility"), variantName: "Olive/M", size: "M", color: "Olive", createdAt: new Date(), updatedAt: new Date() }
            ]);
        }
        if ((await this.countRows(schema_1.skus)) === 0) {
            const variantRows = await client_1.db
                .select({ id: schema_1.productVariants.id, variantName: schema_1.productVariants.variantName, productName: schema_1.products.name })
                .from(schema_1.productVariants)
                .innerJoin(schema_1.products, (0, drizzle_orm_1.eq)(schema_1.productVariants.productId, schema_1.products.id));
            const variantMap = new Map(variantRows.map((item) => [`${item.productName}::${item.variantName}`, item.id]));
            await client_1.db.insert(schema_1.skus).values([
                { variantId: variantMap.get("T-Shirt Basic::Black/M"), skuCode: "SKU-TSH-BLK-M", unit: "pcs", createdAt: new Date(), updatedAt: new Date() },
                { variantId: variantMap.get("T-Shirt Basic::White/L"), skuCode: "SKU-TSH-WHT-L", unit: "pcs", createdAt: new Date(), updatedAt: new Date() },
                { variantId: variantMap.get("Hoodie Urban::Navy/XL"), skuCode: "SKU-HOO-NVY-XL", unit: "pcs", createdAt: new Date(), updatedAt: new Date() },
                { variantId: variantMap.get("Jacket Utility::Olive/M"), skuCode: "SKU-JKT-OLV-M", unit: "pcs", createdAt: new Date(), updatedAt: new Date() }
            ]);
        }
        if ((await this.countRows(schema_1.warehouses)) === 0) {
            await client_1.db.insert(schema_1.warehouses).values([
                { code: "WH-A", name: "Gudang Alpha", createdAt: new Date(), updatedAt: new Date() },
                { code: "WH-B", name: "Gudang Bravo", createdAt: new Date(), updatedAt: new Date() }
            ]);
        }
        if ((await this.countRows(schema_1.locations)) === 0) {
            const warehouseRows = await client_1.db.select({ id: schema_1.warehouses.id, code: schema_1.warehouses.code }).from(schema_1.warehouses);
            const warehouseMap = new Map(warehouseRows.map((item) => [item.code, item.id]));
            await client_1.db.insert(schema_1.locations).values([
                { warehouseId: warehouseMap.get("WH-A"), locationCode: "A-01-R1", status: "ACTIVE", capacity: 500, createdAt: new Date(), updatedAt: new Date() },
                { warehouseId: warehouseMap.get("WH-A"), locationCode: "A-01-R2", status: "ACTIVE", capacity: 450, createdAt: new Date(), updatedAt: new Date() },
                { warehouseId: warehouseMap.get("WH-A"), locationCode: "A-02-R4", status: "ACTIVE", capacity: 380, createdAt: new Date(), updatedAt: new Date() },
                { warehouseId: warehouseMap.get("WH-B"), locationCode: "B-03-R1", status: "ACTIVE", capacity: 420, createdAt: new Date(), updatedAt: new Date() },
                { warehouseId: warehouseMap.get("WH-B"), locationCode: "B-03-R2", status: "HOLD", capacity: 300, createdAt: new Date(), updatedAt: new Date() }
            ]);
        }
        if ((await this.countRows(schema_1.skuLocationStocks)) === 0) {
            const skuRows = await client_1.db.select({ id: schema_1.skus.id, code: schema_1.skus.skuCode }).from(schema_1.skus);
            const locationRows = await client_1.db.select({ id: schema_1.locations.id, code: schema_1.locations.locationCode }).from(schema_1.locations);
            const skuMap = new Map(skuRows.map((item) => [item.code, item.id]));
            const locationMap = new Map(locationRows.map((item) => [item.code, item.id]));
            await client_1.db.insert(schema_1.skuLocationStocks).values([
                { skuId: skuMap.get("SKU-TSH-BLK-M"), locationId: locationMap.get("A-01-R1"), qty: 212, updatedAt: new Date() },
                { skuId: skuMap.get("SKU-TSH-BLK-M"), locationId: locationMap.get("A-01-R2"), qty: 145, updatedAt: new Date() },
                { skuId: skuMap.get("SKU-TSH-BLK-M"), locationId: locationMap.get("B-03-R1"), qty: 75, updatedAt: new Date() },
                { skuId: skuMap.get("SKU-TSH-WHT-L"), locationId: locationMap.get("A-01-R2"), qty: 162, updatedAt: new Date() },
                { skuId: skuMap.get("SKU-TSH-WHT-L"), locationId: locationMap.get("B-03-R1"), qty: 56, updatedAt: new Date() },
                { skuId: skuMap.get("SKU-HOO-NVY-XL"), locationId: locationMap.get("A-02-R4"), qty: 72, updatedAt: new Date() },
                { skuId: skuMap.get("SKU-HOO-NVY-XL"), locationId: locationMap.get("B-03-R1"), qty: 24, updatedAt: new Date() },
                { skuId: skuMap.get("SKU-JKT-OLV-M"), locationId: locationMap.get("A-02-R4"), qty: 42, updatedAt: new Date() }
            ]);
        }
    }
};
exports.DataStoreService = DataStoreService;
exports.DataStoreService = DataStoreService = DataStoreService_1 = __decorate([
    (0, common_1.Injectable)()
], DataStoreService);
