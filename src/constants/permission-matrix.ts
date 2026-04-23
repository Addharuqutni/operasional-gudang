import { PERMISSIONS, type Permission } from "./permissions";
import type { Role } from "./roles";

const P = PERMISSIONS;

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  SUPER_ADMIN: Object.values(P),
  PRODUKSI: [
    P.DASHBOARD_VIEW,
    P.INBOUND_CREATE,
    P.HISTORY_INBOUND_VIEW,
    P.SKU_LOOKUP_VIEW,
    P.STOCK_VIEW,
    P.PROFILE_VIEW,
    P.PROFILE_UPDATE
  ],
  GUDANG: [
    P.DASHBOARD_VIEW,
    P.STOCK_VIEW,
    P.TRANSFER_CREATE,
    P.STOCK_OPNAME_CREATE,
    P.STOCK_OPNAME_REVIEW,
    P.APPROVAL_REVIEW,
    P.RACK_ASSIGNMENT_VIEW,
    P.ADJUSTMENT_REQUEST_CREATE,
    P.DISCREPANCY_REVIEW,
    P.PROFILE_VIEW,
    P.PROFILE_UPDATE,
    P.SKU_LOOKUP_VIEW
  ],
  DISTRIBUSI: [
    P.DASHBOARD_VIEW,
    P.OUTBOUND_CREATE,
    P.PICKING_LIST_VIEW,
    P.HISTORY_OUTBOUND_VIEW,
    P.SKU_LOOKUP_VIEW,
    P.STOCK_VIEW,
    P.PROFILE_VIEW,
    P.PROFILE_UPDATE
  ]
};

export function hasPermission(permissions: Permission[], permission: Permission) {
  return permissions.includes(permission);
}
