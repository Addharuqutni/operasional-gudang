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
exports.StockOpnameController = void 0;
const common_1 = require("@nestjs/common");
const stock_opname_service_1 = require("./stock-opname.service");
const actor_util_1 = require("./common/actor.util");
const permission_decorator_1 = require("./common/permission.decorator");
const stock_opname_dto_1 = require("./dto/stock-opname.dto");
let StockOpnameController = class StockOpnameController {
    constructor(service) {
        this.service = service;
    }
    create(req) {
        const actor = req.actor;
        if (!actor) {
            throw new common_1.UnauthorizedException({
                message: "Aktor tidak ditemukan.",
                code: "UNAUTHORIZED"
            });
        }
        return this.service.createStockOpname(actor, (0, actor_util_1.resolveClientIp)(req));
    }
    sessions() {
        return this.service.listStockOpnameSessions();
    }
    sessionById(id) {
        return this.service.getStockOpnameSession(id);
    }
    upsertLines(id, body) {
        return this.service.upsertStockOpnameLines(id, body.lines ?? []);
    }
    submit(id, req) {
        const actor = req.actor;
        if (!actor) {
            throw new common_1.UnauthorizedException({
                message: "Aktor tidak ditemukan.",
                code: "UNAUTHORIZED"
            });
        }
        return this.service.submitStockOpname(id, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    close(id, req) {
        const actor = req.actor;
        if (!actor) {
            throw new common_1.UnauthorizedException({
                message: "Aktor tidak ditemukan.",
                code: "UNAUTHORIZED"
            });
        }
        return this.service.closeStockOpname(id, actor, (0, actor_util_1.resolveClientIp)(req));
    }
    discrepancies(id) {
        return this.service.listStockOpnameDiscrepancies(id);
    }
};
exports.StockOpnameController = StockOpnameController;
__decorate([
    (0, common_1.Post)(),
    (0, permission_decorator_1.RequireAnyPermission)("stock_opname:create"),
    __param(0, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], StockOpnameController.prototype, "create", null);
__decorate([
    (0, common_1.Get)(),
    (0, permission_decorator_1.RequireAnyPermission)("stock_opname:create", "stock_opname:review", "discrepancy:review"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], StockOpnameController.prototype, "sessions", null);
__decorate([
    (0, common_1.Get)(":id"),
    (0, permission_decorator_1.RequireAnyPermission)("stock_opname:create", "stock_opname:review", "discrepancy:review"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], StockOpnameController.prototype, "sessionById", null);
__decorate([
    (0, common_1.Post)(":id/lines"),
    (0, permission_decorator_1.RequireAnyPermission)("stock_opname:create"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, stock_opname_dto_1.UpsertStockOpnameLinesDto]),
    __metadata("design:returntype", void 0)
], StockOpnameController.prototype, "upsertLines", null);
__decorate([
    (0, common_1.Post)(":id/submit"),
    (0, permission_decorator_1.RequireAnyPermission)("stock_opname:create"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], StockOpnameController.prototype, "submit", null);
__decorate([
    (0, common_1.Post)(":id/close"),
    (0, permission_decorator_1.RequireAnyPermission)("stock_opname:review"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __param(1, (0, common_1.Req)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], StockOpnameController.prototype, "close", null);
__decorate([
    (0, common_1.Get)(":id/discrepancies"),
    (0, permission_decorator_1.RequireAnyPermission)("discrepancy:review", "stock_opname:review"),
    __param(0, (0, common_1.Param)("id", common_1.ParseUUIDPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], StockOpnameController.prototype, "discrepancies", null);
exports.StockOpnameController = StockOpnameController = __decorate([
    (0, common_1.Controller)("api/stock-opnames"),
    __metadata("design:paramtypes", [stock_opname_service_1.StockOpnameService])
], StockOpnameController);
