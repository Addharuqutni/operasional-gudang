import { SetMetadata } from "@nestjs/common";
import type { Permission } from "../domain";

export interface PermissionRule {
  allOf?: Permission[];
  anyOf?: Permission[];
}

export const PERMISSION_RULE_KEY = "permission_rule";

export const RequireAllPermissions = (...permissions: Permission[]) =>
  SetMetadata(PERMISSION_RULE_KEY, {
    allOf: permissions
  } satisfies PermissionRule);

export const RequireAnyPermission = (...permissions: Permission[]) =>
  SetMetadata(PERMISSION_RULE_KEY, {
    anyOf: permissions
  } satisfies PermissionRule);
