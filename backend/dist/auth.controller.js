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
exports.AuthController = void 0;
const common_1 = require("@nestjs/common");
const throttler_1 = require("@nestjs/throttler");
const auth_service_1 = require("./auth.service");
const actor_util_1 = require("./common/actor.util");
const auth_dto_1 = require("./dto/auth.dto");
const error_codes_1 = require("./common/error-codes");
let AuthController = class AuthController {
    constructor(auth) {
        this.auth = auth;
    }
    login(body, req) {
        return this.auth.login(body.email, body.password, (0, actor_util_1.resolveClientIp)(req));
    }
    refresh(req) {
        const token = (0, actor_util_1.resolveBearerToken)(req);
        if (!token) {
            throw new common_1.UnauthorizedException({
                message: "Token otentikasi tidak ditemukan.",
                code: error_codes_1.ERROR_CODES.UNAUTHORIZED
            });
        }
        return this.auth.meByToken(token);
    }
    me(req) {
        const token = (0, actor_util_1.resolveBearerToken)(req);
        if (!token) {
            throw new common_1.UnauthorizedException({
                message: "Token otentikasi tidak ditemukan.",
                code: error_codes_1.ERROR_CODES.UNAUTHORIZED
            });
        }
        return this.auth.meByToken(token);
    }
    logout(req) {
        const token = (0, actor_util_1.resolveBearerToken)(req);
        if (!token) {
            throw new common_1.UnauthorizedException({
                message: "Token otentikasi tidak ditemukan.",
                code: error_codes_1.ERROR_CODES.UNAUTHORIZED
            });
        }
        return this.auth.logoutByToken(token, (0, actor_util_1.resolveClientIp)(req));
    }
};
exports.AuthController = AuthController;
__decorate([
    (0, throttler_1.Throttle)({ default: { limit: 5, ttl: 60000, blockDuration: 300000 } }),
    (0, common_1.Post)("login"),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [auth_dto_1.LoginDto, Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "login", null);
__decorate([
    (0, common_1.Post)("refresh"),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "refresh", null);
__decorate([
    (0, common_1.Get)("me"),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "me", null);
__decorate([
    (0, common_1.Post)("logout"),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "logout", null);
exports.AuthController = AuthController = __decorate([
    (0, common_1.Controller)("api/auth"),
    __metadata("design:paramtypes", [auth_service_1.AuthService])
], AuthController);
