import { BadRequestException, Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, Put, Req, UnauthorizedException } from "@nestjs/common";
import { DataStoreService } from "./data.store";
import type { RequestWithActor } from "./types";
import { resolveClientIp } from "./common/actor.util";
import { RequireAnyPermission } from "./common/permission.decorator";
import { RequireAnyRole } from "./common/role.decorator";
import {
  CreateLocationDto,
  CreateProductDto,
  CreateUserDto,
  CreateVariantSkuDto,
  CreateWarehouseDto,
  UpdateLocationDto,
  UpdateProductDto,
  UpdateRolePermissionsDto,
  UpdateUserDto,
  UpdateVariantSkuDto,
  UpdateWarehouseDto
} from "./dto/master.dto";
import type { Role } from "./domain";

@Controller("api")
export class MastersController {
  constructor(private readonly store: DataStoreService) {}

  @Get("products")
  @RequireAnyPermission("master:product:view")
  products() {
    return this.store.listProducts();
  }

  @Get("variants")
  @RequireAnyPermission("master:variant:view")
  variants() {
    return this.store.listVariants();
  }

  @Get("skus")
  @RequireAnyPermission("master:variant:view", "sku_lookup:view", "inbound:create", "outbound:create", "transfer:create")
  skus() {
    return this.store.listSkus();
  }

  @Get("warehouses")
  @RequireAnyPermission("master:warehouse:view", "rack_assignment:view")
  warehouses() {
    return this.store.listWarehouses();
  }

  @Get("locations")
  @RequireAnyPermission(
    "master:warehouse:view",
    "stocks:view",
    "rack_assignment:view",
    "inbound:create",
    "outbound:create",
    "transfer:create",
    "stock_opname:create"
  )
  locations() {
    return this.store.listLocations();
  }

  @Get("users")
  @RequireAnyPermission("master:user:view")
  users() {
    return this.store.listUsers();
  }

  @Get("roles")
  @RequireAnyPermission("master:role:view")
  roles() {
    return this.store.listRoles();
  }

  @Get("permissions")
  @RequireAnyPermission("master:role:view")
  permissions() {
    return this.store.listPermissions();
  }

  @Get("master/products")
  @RequireAnyRole("SUPER_ADMIN")
  adminProducts() {
    return this.store.listProducts();
  }

  @Post("master/products")
  @RequireAnyRole("SUPER_ADMIN")
  createProduct(@Body() payload: CreateProductDto, @Req() req: RequestWithActor) {
    const actor = this.requireActor(req);
    return this.store.createProduct(payload, actor, resolveClientIp(req));
  }

  @Put("master/products/:id")
  @RequireAnyRole("SUPER_ADMIN")
  updateProduct(@Param("id", ParseUUIDPipe) id: string, @Body() payload: UpdateProductDto, @Req() req: RequestWithActor) {
    const actor = this.requireActor(req);
    return this.store.updateProduct(id, payload, actor, resolveClientIp(req));
  }

  @Delete("master/products/:id")
  @RequireAnyRole("SUPER_ADMIN")
  deleteProduct(@Param("id", ParseUUIDPipe) id: string, @Req() req: RequestWithActor) {
    const actor = this.requireActor(req);
    return this.store.deleteProduct(id, actor, resolveClientIp(req));
  }

  @Get("master/variants")
  @RequireAnyRole("SUPER_ADMIN")
  adminVariants() {
    return this.store.listVariants();
  }

  @Post("master/variants")
  @RequireAnyRole("SUPER_ADMIN")
  createVariant(@Body() payload: CreateVariantSkuDto, @Req() req: RequestWithActor) {
    const actor = this.requireActor(req);
    return this.store.createVariantWithSku(payload, actor, resolveClientIp(req));
  }

  @Put("master/variants/:id")
  @RequireAnyRole("SUPER_ADMIN")
  updateVariant(@Param("id", ParseUUIDPipe) id: string, @Body() payload: UpdateVariantSkuDto, @Req() req: RequestWithActor) {
    const actor = this.requireActor(req);
    return this.store.updateVariantWithSku(id, payload, actor, resolveClientIp(req));
  }

  @Delete("master/variants/:id")
  @RequireAnyRole("SUPER_ADMIN")
  deleteVariant(@Param("id", ParseUUIDPipe) id: string, @Req() req: RequestWithActor) {
    const actor = this.requireActor(req);
    return this.store.deleteVariant(id, actor, resolveClientIp(req));
  }

  @Get("master/warehouses")
  @RequireAnyRole("SUPER_ADMIN")
  adminWarehouses() {
    return this.store.listWarehouses();
  }

  @Post("master/warehouses")
  @RequireAnyRole("SUPER_ADMIN")
  createWarehouse(@Body() payload: CreateWarehouseDto, @Req() req: RequestWithActor) {
    const actor = this.requireActor(req);
    return this.store.createWarehouse(payload, actor, resolveClientIp(req));
  }

  @Put("master/warehouses/:id")
  @RequireAnyRole("SUPER_ADMIN")
  updateWarehouse(@Param("id", ParseUUIDPipe) id: string, @Body() payload: UpdateWarehouseDto, @Req() req: RequestWithActor) {
    const actor = this.requireActor(req);
    return this.store.updateWarehouse(id, payload, actor, resolveClientIp(req));
  }

  @Delete("master/warehouses/:id")
  @RequireAnyRole("SUPER_ADMIN")
  deleteWarehouse(@Param("id", ParseUUIDPipe) id: string, @Req() req: RequestWithActor) {
    const actor = this.requireActor(req);
    return this.store.deleteWarehouse(id, actor, resolveClientIp(req));
  }

  @Get("master/locations")
  @RequireAnyRole("SUPER_ADMIN")
  adminLocations() {
    return this.store.listLocations();
  }

  @Post("master/locations")
  @RequireAnyRole("SUPER_ADMIN")
  createLocation(@Body() payload: CreateLocationDto, @Req() req: RequestWithActor) {
    const actor = this.requireActor(req);
    return this.store.createLocation(payload, actor, resolveClientIp(req));
  }

  @Put("master/locations/:id")
  @RequireAnyRole("SUPER_ADMIN")
  updateLocation(@Param("id", ParseUUIDPipe) id: string, @Body() payload: UpdateLocationDto, @Req() req: RequestWithActor) {
    const actor = this.requireActor(req);
    return this.store.updateLocation(id, payload, actor, resolveClientIp(req));
  }

  @Delete("master/locations/:id")
  @RequireAnyRole("SUPER_ADMIN")
  deleteLocation(@Param("id", ParseUUIDPipe) id: string, @Req() req: RequestWithActor) {
    const actor = this.requireActor(req);
    return this.store.deleteLocation(id, actor, resolveClientIp(req));
  }

  @Get("master/users")
  @RequireAnyRole("SUPER_ADMIN")
  adminUsers() {
    return this.store.listUsers();
  }

  @Post("master/users")
  @RequireAnyRole("SUPER_ADMIN")
  createUser(@Body() payload: CreateUserDto, @Req() req: RequestWithActor) {
    const actor = this.requireActor(req);
    return this.store.createUser(payload, actor, resolveClientIp(req));
  }

  @Put("master/users/:id")
  @RequireAnyRole("SUPER_ADMIN")
  updateUser(@Param("id", ParseUUIDPipe) id: string, @Body() payload: UpdateUserDto, @Req() req: RequestWithActor) {
    const actor = this.requireActor(req);
    return this.store.updateUser(id, payload, actor, resolveClientIp(req));
  }

  @Delete("master/users/:id")
  @RequireAnyRole("SUPER_ADMIN")
  deleteUser(@Param("id", ParseUUIDPipe) id: string, @Req() req: RequestWithActor) {
    const actor = this.requireActor(req);
    return this.store.deleteUser(id, actor, resolveClientIp(req));
  }

  @Get("master/roles")
  @RequireAnyRole("SUPER_ADMIN")
  adminRoles() {
    return this.store.listRoles();
  }

  @Get("master/permissions")
  @RequireAnyRole("SUPER_ADMIN")
  adminPermissions() {
    return this.store.listPermissions();
  }

  @Get("master/role-permissions")
  @RequireAnyRole("SUPER_ADMIN")
  rolePermissions() {
    return this.store.listRolePermissionMatrix();
  }

  @Put("master/roles/:role/permissions")
  @RequireAnyRole("SUPER_ADMIN")
  updateRolePermissions(
    @Param("role") role: string,
    @Body() payload: UpdateRolePermissionsDto,
    @Req() req: RequestWithActor
  ) {
    const actor = this.requireActor(req);
    const normalizedRole = this.parseRole(role);
    return this.store.updateRolePermissions(normalizedRole, payload.permissions, actor, resolveClientIp(req));
  }

  private requireActor(req: RequestWithActor) {
    if (!req.actor) {
      throw new UnauthorizedException({
        message: "Aktor tidak ditemukan.",
        code: "UNAUTHORIZED"
      });
    }
    return req.actor;
  }

  private parseRole(raw: string): Role {
    if (raw === "SUPER_ADMIN" || raw === "PRODUKSI" || raw === "GUDANG" || raw === "DISTRIBUSI") {
      return raw;
    }
    throw new BadRequestException("Role tidak valid.");
  }
}
