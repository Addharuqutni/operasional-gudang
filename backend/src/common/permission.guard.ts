/**
 * Tujuan: Guard otorisasi global untuk validasi token, role, dan permission endpoint API.
 * Caller: Didaftarkan sebagai APP_GUARD di AppModule untuk seluruh request backend.
 * Dependensi: Reflector metadata NestJS, DataStoreService (session + role permission), actor.util.
 * Main Functions: canActivate, hasPermission, isPublicApiPath.
 * Side Effects: Read session/auth cache, read permission dari DB/cache, mutasi request.actor.
 */
import { CanActivate, ExecutionContext, ForbiddenException, Injectable, UnauthorizedException } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { DataStoreService } from "../data.store";
import type { Permission } from "../domain";
import type { RequestWithActor } from "../types";
import { resolveBearerToken } from "./actor.util";
import { PERMISSION_RULE_KEY, type PermissionRule } from "./permission.decorator";
import { ROLE_RULE_KEY, type RoleRule } from "./role.decorator";
import { ERROR_CODES } from "./error-codes";

const PUBLIC_API_PATHS = new Set<string>([
  "/api/health",
  "/api/auth/login"
]);

@Injectable()
export class PermissionGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly store: DataStoreService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<RequestWithActor>();
    const rule = this.reflector.getAllAndOverride<PermissionRule | undefined>(PERMISSION_RULE_KEY, [
      context.getHandler(),
      context.getClass()
    ]);
    const roleRule = this.reflector.getAllAndOverride<RoleRule | undefined>(ROLE_RULE_KEY, [
      context.getHandler(),
      context.getClass()
    ]);

    const path = request.path ?? request.url ?? "";
    const isApiPath = path.startsWith("/api");
    const isPreflight = request.method?.toUpperCase() === "OPTIONS";
    const hasPolicy = Boolean(rule || roleRule);
    const requiresAuth = !isPreflight && (hasPolicy || (isApiPath && !this.isPublicApiPath(path)));

    if (!requiresAuth) {
      return true;
    }

    const token = resolveBearerToken(request);
    if (!token) {
      throw new UnauthorizedException({
        message: "Token otentikasi tidak ditemukan.",
        code: ERROR_CODES.UNAUTHORIZED
      });
    }

    const actor = this.store.resolveActorByToken(token);
    request.actor = {
      id: actor.id,
      name: actor.name,
      email: actor.email,
      role: actor.role
    };

    if (!rule && !roleRule) {
      return true;
    }

    if (roleRule?.anyOf && !roleRule.anyOf.includes(actor.role)) {
      throw new ForbiddenException({
        message: "Akses endpoint ini hanya untuk role tertentu.",
        code: ERROR_CODES.FORBIDDEN_ROLE
      });
    }

    if (!rule) {
      return true;
    }

    const permissions = await this.store.getPermissionsForRoleDb(actor.role);

    if (rule.allOf && !rule.allOf.every((permission) => this.hasPermission(permissions, permission))) {
      throw new ForbiddenException({
        message: "Akses ditolak untuk endpoint ini.",
        code: ERROR_CODES.FORBIDDEN
      });
    }

    if (rule.anyOf && !rule.anyOf.some((permission) => this.hasPermission(permissions, permission))) {
      throw new ForbiddenException({
        message: "Akses ditolak untuk endpoint ini.",
        code: ERROR_CODES.FORBIDDEN
      });
    }

    return true;
  }

  private hasPermission(owned: Permission[], asked: Permission): boolean {
    return owned.includes(asked);
  }

  private isPublicApiPath(path: string): boolean {
    const normalized = path.split("?")[0] ?? path;
    return PUBLIC_API_PATHS.has(normalized);
  }
}
