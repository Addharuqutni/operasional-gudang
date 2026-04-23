import { apiRequest } from "../client";
import { withMockFallback } from "../fallback";
import { mockApi } from "../../mocks/mock-api";
import type { ApiResult } from "../../types/api";
import type {
  AdjustmentRequestItem,
  LocationItem,
  LocationUpdatePayload,
  LocationUpsertPayload,
  ProductItem,
  ProductUpdatePayload,
  ProductUpsertPayload,
  ProductVariantItem,
  RolePermissionMatrixItem,
  SkuItem,
  UserItem,
  UserUpdatePayload,
  UserUpsertPayload,
  VariantSkuUpdatePayload,
  VariantSkuUpsertPayload,
  WarehouseItem,
  WarehouseUpdatePayload,
  WarehouseUpsertPayload
} from "../../types/domain";
import type { Role } from "../../constants/roles";

export const mastersRepository = {
  products(): Promise<ApiResult<ProductItem[]>> {
    return withMockFallback(
      () => apiRequest<ProductItem[]>({ path: "/api/products", method: "GET" }),
      () => mockApi.products(),
      "masters.products"
    );
  },

  variants(): Promise<ApiResult<ProductVariantItem[]>> {
    return withMockFallback(
      () => apiRequest<ProductVariantItem[]>({ path: "/api/variants", method: "GET" }),
      () => mockApi.variants(),
      "masters.variants"
    );
  },

  skus(): Promise<ApiResult<SkuItem[]>> {
    return withMockFallback(
      () => apiRequest<SkuItem[]>({ path: "/api/skus", method: "GET" }),
      () => mockApi.skus(),
      "masters.skus"
    );
  },

  warehouses(): Promise<ApiResult<WarehouseItem[]>> {
    return withMockFallback(
      () => apiRequest<WarehouseItem[]>({ path: "/api/warehouses", method: "GET" }),
      () => mockApi.warehouses(),
      "masters.warehouses"
    );
  },

  locations(): Promise<ApiResult<LocationItem[]>> {
    return withMockFallback(
      () => apiRequest<LocationItem[]>({ path: "/api/locations", method: "GET" }),
      () => mockApi.locations(),
      "masters.locations"
    );
  },

  users(): Promise<ApiResult<UserItem[]>> {
    return withMockFallback(
      () => apiRequest<UserItem[]>({ path: "/api/users", method: "GET" }),
      () => mockApi.users(),
      "masters.users"
    );
  },

  adminProducts(): Promise<ApiResult<ProductItem[]>> {
    return withMockFallback(
      () => apiRequest<ProductItem[]>({ path: "/api/master/products", method: "GET" }),
      () => mockApi.products(),
      "masters.adminProducts"
    );
  },

  createProduct(payload: ProductUpsertPayload): Promise<ApiResult<ProductItem>> {
    return withMockFallback(
      () => apiRequest<ProductItem>({ path: "/api/master/products", method: "POST", body: JSON.stringify(payload) }),
      () => mockApi.createProduct(payload),
      "masters.createProduct"
    );
  },

  updateProduct(id: string, payload: ProductUpdatePayload): Promise<ApiResult<ProductItem>> {
    return withMockFallback(
      () => apiRequest<ProductItem>({ path: `/api/master/products/${id}`, method: "PUT", body: JSON.stringify(payload) }),
      () => mockApi.updateProduct(id, payload),
      "masters.updateProduct"
    );
  },

  deleteProduct(id: string): Promise<ApiResult<{ ok: true }>> {
    return withMockFallback(
      () => apiRequest<{ ok: true }>({ path: `/api/master/products/${id}`, method: "DELETE" }),
      () => mockApi.deleteProduct(id),
      "masters.deleteProduct"
    );
  },

  adminVariants(): Promise<ApiResult<ProductVariantItem[]>> {
    return withMockFallback(
      () => apiRequest<ProductVariantItem[]>({ path: "/api/master/variants", method: "GET" }),
      () => mockApi.variants(),
      "masters.adminVariants"
    );
  },

  createVariant(payload: VariantSkuUpsertPayload): Promise<ApiResult<ProductVariantItem>> {
    return withMockFallback(
      () => apiRequest<ProductVariantItem>({ path: "/api/master/variants", method: "POST", body: JSON.stringify(payload) }),
      () => mockApi.createVariant(payload),
      "masters.createVariant"
    );
  },

  updateVariant(id: string, payload: VariantSkuUpdatePayload): Promise<ApiResult<ProductVariantItem>> {
    return withMockFallback(
      () => apiRequest<ProductVariantItem>({ path: `/api/master/variants/${id}`, method: "PUT", body: JSON.stringify(payload) }),
      () => mockApi.updateVariant(id, payload),
      "masters.updateVariant"
    );
  },

  deleteVariant(id: string): Promise<ApiResult<{ ok: true }>> {
    return withMockFallback(
      () => apiRequest<{ ok: true }>({ path: `/api/master/variants/${id}`, method: "DELETE" }),
      () => mockApi.deleteVariant(id),
      "masters.deleteVariant"
    );
  },

  adminWarehouses(): Promise<ApiResult<WarehouseItem[]>> {
    return withMockFallback(
      () => apiRequest<WarehouseItem[]>({ path: "/api/master/warehouses", method: "GET" }),
      () => mockApi.warehouses(),
      "masters.adminWarehouses"
    );
  },

  createWarehouse(payload: WarehouseUpsertPayload): Promise<ApiResult<WarehouseItem>> {
    return withMockFallback(
      () => apiRequest<WarehouseItem>({ path: "/api/master/warehouses", method: "POST", body: JSON.stringify(payload) }),
      () => mockApi.createWarehouse(payload),
      "masters.createWarehouse"
    );
  },

  updateWarehouse(id: string, payload: WarehouseUpdatePayload): Promise<ApiResult<WarehouseItem>> {
    return withMockFallback(
      () => apiRequest<WarehouseItem>({ path: `/api/master/warehouses/${id}`, method: "PUT", body: JSON.stringify(payload) }),
      () => mockApi.updateWarehouse(id, payload),
      "masters.updateWarehouse"
    );
  },

  deleteWarehouse(id: string): Promise<ApiResult<{ ok: true }>> {
    return withMockFallback(
      () => apiRequest<{ ok: true }>({ path: `/api/master/warehouses/${id}`, method: "DELETE" }),
      () => mockApi.deleteWarehouse(id),
      "masters.deleteWarehouse"
    );
  },

  adminLocations(): Promise<ApiResult<LocationItem[]>> {
    return withMockFallback(
      () => apiRequest<LocationItem[]>({ path: "/api/master/locations", method: "GET" }),
      () => mockApi.locations(),
      "masters.adminLocations"
    );
  },

  createLocation(payload: LocationUpsertPayload): Promise<ApiResult<LocationItem>> {
    return withMockFallback(
      () => apiRequest<LocationItem>({ path: "/api/master/locations", method: "POST", body: JSON.stringify(payload) }),
      () => mockApi.createLocation(payload),
      "masters.createLocation"
    );
  },

  updateLocation(id: string, payload: LocationUpdatePayload): Promise<ApiResult<LocationItem>> {
    return withMockFallback(
      () => apiRequest<LocationItem>({ path: `/api/master/locations/${id}`, method: "PUT", body: JSON.stringify(payload) }),
      () => mockApi.updateLocation(id, payload),
      "masters.updateLocation"
    );
  },

  deleteLocation(id: string): Promise<ApiResult<{ ok: true }>> {
    return withMockFallback(
      () => apiRequest<{ ok: true }>({ path: `/api/master/locations/${id}`, method: "DELETE" }),
      () => mockApi.deleteLocation(id),
      "masters.deleteLocation"
    );
  },

  adminUsers(): Promise<ApiResult<UserItem[]>> {
    return withMockFallback(
      () => apiRequest<UserItem[]>({ path: "/api/master/users", method: "GET" }),
      () => mockApi.users(),
      "masters.adminUsers"
    );
  },

  createUser(payload: UserUpsertPayload): Promise<ApiResult<UserItem>> {
    return withMockFallback(
      () => apiRequest<UserItem>({ path: "/api/master/users", method: "POST", body: JSON.stringify(payload) }),
      () => mockApi.createUser(payload),
      "masters.createUser"
    );
  },

  updateUser(id: string, payload: UserUpdatePayload): Promise<ApiResult<UserItem>> {
    return withMockFallback(
      () => apiRequest<UserItem>({ path: `/api/master/users/${id}`, method: "PUT", body: JSON.stringify(payload) }),
      () => mockApi.updateUser(id, payload),
      "masters.updateUser"
    );
  },

  deleteUser(id: string): Promise<ApiResult<{ ok: true }>> {
    return withMockFallback(
      () => apiRequest<{ ok: true }>({ path: `/api/master/users/${id}`, method: "DELETE" }),
      () => mockApi.deleteUser(id),
      "masters.deleteUser"
    );
  },

  adminRoles(): Promise<ApiResult<Role[]>> {
    return withMockFallback(
      () => apiRequest<Role[]>({ path: "/api/master/roles", method: "GET" }),
      () => mockApi.roles(),
      "masters.adminRoles"
    );
  },

  adminPermissions(): Promise<ApiResult<string[]>> {
    return withMockFallback(
      () => apiRequest<string[]>({ path: "/api/master/permissions", method: "GET" }),
      () => mockApi.permissions(),
      "masters.adminPermissions"
    );
  },

  adminRolePermissions(): Promise<ApiResult<RolePermissionMatrixItem[]>> {
    return withMockFallback(
      () => apiRequest<RolePermissionMatrixItem[]>({ path: "/api/master/role-permissions", method: "GET" }),
      () => mockApi.rolePermissions(),
      "masters.adminRolePermissions"
    );
  },

  updateRolePermissions(role: Role, permissions: string[]): Promise<ApiResult<RolePermissionMatrixItem>> {
    return withMockFallback(
      () =>
        apiRequest<RolePermissionMatrixItem>({
          path: `/api/master/roles/${role}/permissions`,
          method: "PUT",
          body: JSON.stringify({ permissions })
        }),
      () => mockApi.updateRolePermissions(role, permissions),
      "masters.updateRolePermissions"
    );
  },

  adjustmentRequests(): Promise<ApiResult<AdjustmentRequestItem[]>> {
    return withMockFallback(
      () => apiRequest<AdjustmentRequestItem[]>({ path: "/api/inventory/adjustment-requests", method: "GET" }),
      () => mockApi.adjustmentRequests(),
      "masters.adjustmentRequests"
    );
  },

  createAdjustmentRequest(payload: Omit<AdjustmentRequestItem, "id" | "status" | "submittedAt">): Promise<ApiResult<AdjustmentRequestItem>> {
    return withMockFallback(
      () => apiRequest<AdjustmentRequestItem>({ path: "/api/inventory/adjustment", method: "POST", body: JSON.stringify(payload) }),
      () => mockApi.createAdjustmentRequest(payload),
      "masters.createAdjustmentRequest"
    );
  }
};
