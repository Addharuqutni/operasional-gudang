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
exports.ApprovalsController = void 0;
const common_1 = require("@nestjs/common");
const data_store_1 = require("./data.store");
const actor_util_1 = require("./common/actor.util");
const permission_decorator_1 = require("./common/permission.decorator");
const pagination_dto_1 = require("./dto/pagination.dto");
const error_codes_1 = require("./common/error-codes");
let ApprovalsController = class ApprovalsController {
    constructor(store) {
        this.store = store;
    }
    list(query) {
        return this.store.listApprovals({ offset: query.offset, limit: query.limit });
    }
    byId(id) {
        return this.store.getApprovalById(id);
    }
    approve(id, req) {
        const actor = req.actor;
        if (!actor) {
            throw new common_1.UnauthorizedException({
                message: "Aktor tidak ditemukan.",
                code: error_codes_1.ERROR_CODES.UNAUTHORIZED
            });
        }
        if (actor.role !== "SUPER_ADMIN") {
            throw new common_1.ForbiddenException({
                message: "Hanya Super Admin yang dapat approve.",
                code: error_codes_1.ERROR_CODES.FORBIDDEN_APPROVAL_ROLE
            });
        }
        return this.store.approve(id, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    reject(id, req) {
        const actor = req.actor;
        if (!actor) {
            throw new common_1.UnauthorizedException({
                message: "Aktor tidak ditemukan.",
                code: error_codes_1.ERROR_CODES.UNAUTHORIZED
            });
        }
        if (actor.role !== "SUPER_ADMIN") {
            throw new common_1.ForbiddenException({
                message: "Hanya Super Admin yang dapat reject.",
                code: error_codes_1.ERROR_CODES.FORBIDDEN_APPROVAL_ROLE
            });
        }
        return this.store.reject(id, actor, (0, actor_util_1.resolveClientIp)(req));
    }
};
exports.ApprovalsController = ApprovalsController;
__decorate([
    (0, common_1.Get)(),
    (0, permission_decorator_1.RequireAnyPermission)("approval:review"),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [pagination_dto_1.PaginationQueryDto]),
    __metadata("design:returntype", void 0)
], ApprovalsController.prototype, "list", null);
__decorate([
    (0, common_1.Get)(":id"),
    (0, permission_decorator_1.RequireAnyPermission)("approval:review"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], ApprovalsController.prototype, "byId", null);
__decorate([
    (0, common_1.Post)(":id/approve"),
    (0, permission_decorator_1.RequireAnyPermission)("approval:review"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ApprovalsController.prototype, "approve", null);
__decorate([
    (0, common_1.Post)(":id/reject"),
    (0, permission_decorator_1.RequireAnyPermission)("approval:review"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], ApprovalsController.prototype, "reject", null);
exports.ApprovalsController = ApprovalsController = __decorate([
    (0, common_1.Controller)("api/approvals"),
    __metadata("design:paramtypes", [data_store_1.DataStoreService])
], ApprovalsController);
