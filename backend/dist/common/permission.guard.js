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
Object.defineProperty(exports, "__esModule", { value: true });
exports.PermissionGuard = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const data_store_1 = require("../data.store");
const actor_util_1 = require("./actor.util");
const permission_decorator_1 = require("./permission.decorator");
const role_decorator_1 = require("./role.decorator");
const error_codes_1 = require("./error-codes");
const PUBLIC_API_PATHS = new Set([
    "/api/health",
    "/api/auth/login"
]);
let PermissionGuard = class PermissionGuard {
    constructor(reflector, store) {
        this.reflector = reflector;
        this.store = store;
    }
    async canActivate(context) {
        const request = context.switchToHttp().getRequest();
        const rule = this.reflector.getAllAndOverride(permission_decorator_1.PERMISSION_RULE_KEY, [
            context.getHandler(),
            context.getClass()
        ]);
        const roleRule = this.reflector.getAllAndOverride(role_decorator_1.ROLE_RULE_KEY, [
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
        const token = (0, actor_util_1.resolveBearerToken)(request);
        if (!token) {
            throw new common_1.UnauthorizedException({
                message: "Token otentikasi tidak ditemukan.",
                code: error_codes_1.ERROR_CODES.UNAUTHORIZED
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
            throw new common_1.ForbiddenException({
                message: "Akses endpoint ini hanya untuk role tertentu.",
                code: error_codes_1.ERROR_CODES.FORBIDDEN_ROLE
            });
        }
        if (!rule) {
            return true;
        }
        const permissions = await this.store.getPermissionsForRoleDb(actor.role);
        if (rule.allOf && !rule.allOf.every((permission) => this.hasPermission(permissions, permission))) {
            throw new common_1.ForbiddenException({
                message: "Akses ditolak untuk endpoint ini.",
                code: error_codes_1.ERROR_CODES.FORBIDDEN
            });
        }
        if (rule.anyOf && !rule.anyOf.some((permission) => this.hasPermission(permissions, permission))) {
            throw new common_1.ForbiddenException({
                message: "Akses ditolak untuk endpoint ini.",
                code: error_codes_1.ERROR_CODES.FORBIDDEN
            });
        }
        return true;
    }
    hasPermission(owned, asked) {
        return owned.includes(asked);
    }
    isPublicApiPath(path) {
        const normalized = path.split("?")[0] ?? path;
        return PUBLIC_API_PATHS.has(normalized);
    }
};
exports.PermissionGuard = PermissionGuard;
exports.PermissionGuard = PermissionGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [core_1.Reflector,
        data_store_1.DataStoreService])
], PermissionGuard);
