import { SetMetadata } from "@nestjs/common";
import type { Role } from "../domain";

export interface RoleRule {
  anyOf?: Role[];
}

export const ROLE_RULE_KEY = "role_rule";

export const RequireAnyRole = (...roles: Role[]) =>
  SetMetadata(ROLE_RULE_KEY, {
    anyOf: roles
  } satisfies RoleRule);
