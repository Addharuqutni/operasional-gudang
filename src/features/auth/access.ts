import type { Permission } from "../../constants/permissions";
import { hasPermission as checkPermission } from "../../constants/permission-matrix";
import { useAuthStore } from "../../store/auth-store";

export function useAccess() {
  const currentUser = useAuthStore((state) => state.currentUser);

  return {
    role: currentUser?.role,
    permissions: (currentUser?.permissions ?? []) as Permission[],
    can: (permission: Permission) =>
      checkPermission((currentUser?.permissions ?? []) as Permission[], permission)
  };
}
