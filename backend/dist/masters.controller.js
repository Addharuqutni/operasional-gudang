"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.MastersController = void 0;
const common_1 = require("@nestjs/common");
const data_store_1 = require("./data.store");
const actor_util_1 = require("./common/actor.util");
const permission_decorator_1 = require("./common/permission.decorator");
const role_decorator_1 = require("./common/role.decorator");
const master_dto_1 = require("./dto/master.dto");
let MastersController = class MastersController {
    constructor(store) {
        this.store = store;
    }
    products() {
        return this.store.listProducts();
    }
    variants() {
        return this.store.listVariants();
    }
    skus() {
        return this.store.listSkus();
    }
    warehouses() {
        return this.store.listWarehouses();
    }
    locations() {
        return this.store.listLocations();
    }
    users() {
        return this.store.listUsers();
    }
    roles() {
        return this.store.listRoles();
    }
    permissions() {
        return this.store.listPermissions();
    }
    adminProducts() {
        return this.store.listProducts();
    }
    createProduct(payload, req) {
        const actor = this.requireActor(req);
        return this.store.createProduct(payload, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    updateProduct(id, payload, req) {
        const actor = this.requireActor(req);
        return this.store.updateProduct(id, payload, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    deleteProduct(id, req) {
        const actor = this.requireActor(req);
        return this.store.deleteProduct(id, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    adminVariants() {
        return this.store.listVariants();
    }
    createVariant(payload, req) {
        const actor = this.requireActor(req);
        return this.store.createVariantWithSku(payload, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    updateVariant(id, payload, req) {
        const actor = this.requireActor(req);
        return this.store.updateVariantWithSku(id, payload, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    deleteVariant(id, req) {
        const actor = this.requireActor(req);
        return this.store.deleteVariant(id, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    adminWarehouses() {
        return this.store.listWarehouses();
    }
    createWarehouse(payload, req) {
        const actor = this.requireActor(req);
        return this.store.createWarehouse(payload, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    updateWarehouse(id, payload, req) {
        const actor = this.requireActor(req);
        return this.store.updateWarehouse(id, payload, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    deleteWarehouse(id, req) {
        const actor = this.requireActor(req);
        return this.store.deleteWarehouse(id, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    adminLocations() {
        return this.store.listLocations();
    }
    createLocation(payload, req) {
        const actor = this.requireActor(req);
        return this.store.createLocation(payload, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    updateLocation(id, payload, req) {
        const actor = this.requireActor(req);
        return this.store.updateLocation(id, payload, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    deleteLocation(id, req) {
        const actor = this.requireActor(req);
        return this.store.deleteLocation(id, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    adminUsers() {
        return this.store.listUsers();
    }
    createUser(payload, req) {
        const actor = this.requireActor(req);
        return this.store.createUser(payload, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    updateUser(id, payload, req) {
        const actor = this.requireActor(req);
        return this.store.updateUser(id, payload, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    deleteUser(id, req) {
        const actor = this.requireActor(req);
        return this.store.deleteUser(id, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    adminRoles() {
        return this.store.listRoles();
    }
    adminPermissions() {
        return this.store.listPermissions();
    }
    rolePermissions() {
        return this.store.listRolePermissionMatrix();
    }
    updateRolePermissions(role, payload, req) {
        const actor = this.requireActor(req);
        const normalizedRole = this.parseRole(role);
        return this.store.updateRolePermissions(normalizedRole, payload.permissions, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    requireActor(req) {
        if (!req.actor) {
            throw new common_1.UnauthorizedException({
                message: "Aktor tidak ditemukan.",
                code: "UNAUTHORIZED"
            });
        }
        return req.actor;
    }
    parseRole(raw) {
        if (raw === "SUPER_ADMIN" || raw === "PRODUKSI" || raw === "GUDANG" || raw === "DISTRIBUSI") {
            return raw;
        }
        throw new common_1.BadRequestException("Role tidak valid.");
    }
};
exports.MastersController = MastersController;
__decorate([
    (0, common_1.Get)("products"),
    (0, permission_decorator_1.RequireAnyPermission)("master:product:view"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "products", null);
__decorate([
    (0, common_1.Get)("variants"),
    (0, permission_decorator_1.RequireAnyPermission)("master:variant:view"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "variants", null);
__decorate([
    (0, common_1.Get)("skus"),
    (0, permission_decorator_1.RequireAnyPermission)("master:variant:view", "sku_lookup:view", "inbound:create", "outbound:create", "transfer:create"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "skus", null);
__decorate([
    (0, common_1.Get)("warehouses"),
    (0, permission_decorator_1.RequireAnyPermission)("master:warehouse:view", "rack_assignment:view"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "warehouses", null);
__decorate([
    (0, common_1.Get)("locations"),
    (0, permission_decorator_1.RequireAnyPermission)("master:warehouse:view", "stocks:view", "rack_assignment:view", "inbound:create", "outbound:create", "transfer:create", "stock_opname:create"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "locations", null);
__decorate([
    (0, common_1.Get)("users"),
    (0, permission_decorator_1.RequireAnyPermission)("master:user:view"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "users", null);
__decorate([
    (0, common_1.Get)("roles"),
    (0, permission_decorator_1.RequireAnyPermission)("master:role:view"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "roles", null);
__decorate([
    (0, common_1.Get)("permissions"),
    (0, permission_decorator_1.RequireAnyPermission)("master:role:view"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "permissions", null);
__decorate([
    (0, common_1.Get)("master/products"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "adminProducts", null);
__decorate([
    (0, common_1.Post)("master/products"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [master_dto_1.CreateProductDto, Object]),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "createProduct", null);
__decorate([
    (0, common_1.Put)("master/products/:id"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, master_dto_1.UpdateProductDto, Object]),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "updateProduct", null);
__decorate([
    (0, common_1.Delete)("master/products/:id"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "deleteProduct", null);
__decorate([
    (0, common_1.Get)("master/variants"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "adminVariants", null);
__decorate([
    (0, common_1.Post)("master/variants"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [master_dto_1.CreateVariantSkuDto, Object]),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "createVariant", null);
__decorate([
    (0, common_1.Put)("master/variants/:id"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, master_dto_1.UpdateVariantSkuDto, Object]),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "updateVariant", null);
__decorate([
    (0, common_1.Delete)("master/variants/:id"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "deleteVariant", null);
__decorate([
    (0, common_1.Get)("master/warehouses"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "adminWarehouses", null);
__decorate([
    (0, common_1.Post)("master/warehouses"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [master_dto_1.CreateWarehouseDto, Object]),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "createWarehouse", null);
__decorate([
    (0, common_1.Put)("master/warehouses/:id"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, master_dto_1.UpdateWarehouseDto, Object]),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "updateWarehouse", null);
__decorate([
    (0, common_1.Delete)("master/warehouses/:id"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "deleteWarehouse", null);
__decorate([
    (0, common_1.Get)("master/locations"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "adminLocations", null);
__decorate([
    (0, common_1.Post)("master/locations"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [master_dto_1.CreateLocationDto, Object]),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "createLocation", null);
__decorate([
    (0, common_1.Put)("master/locations/:id"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, master_dto_1.UpdateLocationDto, Object]),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "updateLocation", null);
__decorate([
    (0, common_1.Delete)("master/locations/:id"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "deleteLocation", null);
__decorate([
    (0, common_1.Get)("master/users"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "adminUsers", null);
__decorate([
    (0, common_1.Post)("master/users"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [master_dto_1.CreateUserDto, Object]),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "createUser", null);
__decorate([
    (0, common_1.Put)("master/users/:id"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, master_dto_1.UpdateUserDto, Object]),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "updateUser", null);
__decorate([
    (0, common_1.Delete)("master/users/:id"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "deleteUser", null);
__decorate([
    (0, common_1.Get)("master/roles"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "adminRoles", null);
__decorate([
    (0, common_1.Get)("master/permissions"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "adminPermissions", null);
__decorate([
    (0, common_1.Get)("master/role-permissions"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "rolePermissions", null);
__decorate([
    (0, common_1.Put)("master/roles/:role/permissions"),
    (0, role_decorator_1.RequireAnyRole)("SUPER_ADMIN"),
    __param(0, (0, common_1.Param)("role")),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, master_dto_1.UpdateRolePermissionsDto, Object]),
    __metadata("design:returntype", void 0)
], MastersController.prototype, "updateRolePermissions", null);
exports.MastersController = MastersController = __decorate([
    (0, common_1.Controller)("api"),
    __metadata("design:paramtypes", [data_store_1.DataStoreService])
], MastersController);
