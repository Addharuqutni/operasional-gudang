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
exports.InventoryController = void 0;
const common_1 = require("@nestjs/common");
const inventory_service_1 = require("./inventory.service");
const actor_util_1 = require("./common/actor.util");
const permission_decorator_1 = require("./common/permission.decorator");
const inventory_dto_1 = require("./dto/inventory.dto");
let InventoryController = class InventoryController {
    constructor(store) {
        this.store = store;
    }
    createInbound(payload, req) {
        const actor = req.actor;
        if (!actor) {
            throw new common_1.UnauthorizedException({
                message: "Aktor tidak ditemukan.",
                code: "UNAUTHORIZED"
            });
        }
        return this.store.createInbound(payload, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    createOutbound(payload, req) {
        const actor = req.actor;
        if (!actor) {
            throw new common_1.UnauthorizedException({
                message: "Aktor tidak ditemukan.",
                code: "UNAUTHORIZED"
            });
        }
        return this.store.createOutbound(payload, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    createTransfer(payload, req) {
        const actor = req.actor;
        if (!actor) {
            throw new common_1.UnauthorizedException({
                message: "Aktor tidak ditemukan.",
                code: "UNAUTHORIZED"
            });
        }
        return this.store.createTransfer(payload, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    createAdjustmentRequest(payload, req) {
        const actor = req.actor;
        if (!actor) {
            throw new common_1.UnauthorizedException({
                message: "Aktor tidak ditemukan.",
                code: "UNAUTHORIZED"
            });
        }
        return this.store.createAdjustmentRequest(payload, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    adjustmentRequests() {
        return this.store.listAdjustmentRequests();
    }
    async transactions(query, req) {
        const actor = req.actor;
        if (!actor) {
            throw new common_1.UnauthorizedException({
                message: "Aktor tidak ditemukan.",
                code: "UNAUTHORIZED"
            });
        }
        const role = actor.role;
        const type = query.type;
        const normalized = type?.toUpperCase();
        const canViewAll = await this.store.hasPermissionForRole(role, "inventory_transactions:view");
        const canInboundHistory = await this.store.hasPermissionForRole(role, "history:inbound:view");
        const canOutboundHistory = await this.store.hasPermissionForRole(role, "history:outbound:view");
        if (!normalized && !canViewAll) {
            throw new common_1.ForbiddenException({
                message: "Akses daftar semua transaksi hanya untuk role dengan izin inventory transactions.",
                code: "FORBIDDEN_TRANSACTIONS_SCOPE"
            });
        }
        if (normalized === "INBOUND" && !canViewAll && !canInboundHistory) {
            throw new common_1.ForbiddenException({
                message: "Role ini tidak memiliki akses ke history inbound.",
                code: "FORBIDDEN_TRANSACTIONS_SCOPE"
            });
        }
        if (normalized === "OUTBOUND" && !canViewAll && !canOutboundHistory) {
            throw new common_1.ForbiddenException({
                message: "Role ini tidak memiliki akses ke history outbound.",
                code: "FORBIDDEN_TRANSACTIONS_SCOPE"
            });
        }
        if (normalized && !["INBOUND", "OUTBOUND"].includes(normalized) && !canViewAll) {
            throw new common_1.ForbiddenException({
                message: "Role ini tidak memiliki akses untuk jenis transaksi tersebut.",
                code: "FORBIDDEN_TRANSACTIONS_SCOPE"
            });
        }
        return this.store.listTransactions(type);
    }
    transactionById(id, req) {
        const actor = req.actor;
        if (!actor) {
            throw new common_1.UnauthorizedException({
                message: "Aktor tidak ditemukan.",
                code: "UNAUTHORIZED"
            });
        }
        return this.store.getTransactionById(id, actor.role);
    }
    pickingList() {
        return this.store.listPickingList();
    }
};
exports.InventoryController = InventoryController;
__decorate([
    (0, common_1.Post)("inbound"),
    (0, permission_decorator_1.RequireAnyPermission)("inbound:create"),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [inventory_dto_1.InboundDto, Object]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "createInbound", null);
__decorate([
    (0, common_1.Post)("outbound"),
    (0, permission_decorator_1.RequireAnyPermission)("outbound:create"),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [inventory_dto_1.OutboundDto, Object]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "createOutbound", null);
__decorate([
    (0, common_1.Post)("transfer"),
    (0, permission_decorator_1.RequireAnyPermission)("transfer:create"),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [inventory_dto_1.TransferDto, Object]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "createTransfer", null);
__decorate([
    (0, common_1.Post)("adjustment"),
    (0, permission_decorator_1.RequireAnyPermission)("adjustment_request:create"),
    __param(0, (0, common_1.Body)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [inventory_dto_1.AdjustmentRequestDto, Object]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "createAdjustmentRequest", null);
__decorate([
    (0, common_1.Get)("adjustment-requests"),
    (0, permission_decorator_1.RequireAnyPermission)("adjustment_request:create", "master:user:view"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "adjustmentRequests", null);
__decorate([
    (0, common_1.Get)("transactions"),
    (0, permission_decorator_1.RequireAnyPermission)("inventory_transactions:view", "history:inbound:view", "history:outbound:view"),
    __param(0, (0, common_1.Query)()),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [inventory_dto_1.InventoryTransactionsQueryDto, Object]),
    __metadata("design:returntype", Promise)
], InventoryController.prototype, "transactions", null);
__decorate([
    (0, common_1.Get)("transactions/:id"),
    (0, permission_decorator_1.RequireAnyPermission)("inventory_transactions:view", "history:inbound:view", "history:outbound:view"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "transactionById", null);
__decorate([
    (0, common_1.Get)("picking-list"),
    (0, permission_decorator_1.RequireAnyPermission)("picking:view"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], InventoryController.prototype, "pickingList", null);
exports.InventoryController = InventoryController = __decorate([
    (0, common_1.Controller)("api/inventory"),
    __metadata("design:paramtypes", [inventory_service_1.InventoryService])
], InventoryController);
