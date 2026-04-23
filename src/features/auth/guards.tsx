import { Navigate, Outlet } from "react-router-dom";
import type { ReactElement } from "react";
import type { Permission } from "../../constants/permissions";
import { APP_ROUTES } from "../../constants/routes";
import type { Role } from "../../constants/roles";
import { useAuthStore } from "../../store/auth-store";

export function RequireAuth() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  if (!isAuthenticated) {
    return <Navigate to={APP_ROUTES.LOGIN} replace />;
  }

  return <Outlet />;
}

export function RequirePermission({ permission, children }: { permission: Permission; children: ReactElement }) {
  const can = useAuthStore((state) => state.hasPermission);
  if (!can(permission)) {
    return <Navigate to={APP_ROUTES.DASHBOARD} replace />;
  }

  return children;
}

export function RequireRole({ role, children }: { role: Role; children: ReactElement }) {
  const currentRole = useAuthStore((state) => state.currentUser?.role);
  if (currentRole !== role) {
    return <Navigate to={APP_ROUTES.DASHBOARD} replace />;
  }
  return children;
}
