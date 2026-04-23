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
exports.ReportsController = void 0;
const common_1 = require("@nestjs/common");
const data_store_1 = require("./data.store");
const permission_decorator_1 = require("./common/permission.decorator");
let ReportsController = class ReportsController {
    constructor(store) {
        this.store = store;
    }
    inventoryMovement() {
        return this.store.reportsInventoryMovement();
    }
    stockDiscrepancies() {
        return this.store.reportsStockDiscrepancies();
    }
    locationStocks() {
        return this.store.reportsLocationStocks();
    }
};
exports.ReportsController = ReportsController;
__decorate([
    (0, common_1.Get)("inventory-movement"),
    (0, permission_decorator_1.RequireAnyPermission)("reports:view"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], ReportsController.prototype, "inventoryMovement", null);
__decorate([
    (0, common_1.Get)("stock-discrepancies"),
    (0, permission_decorator_1.RequireAnyPermission)("reports:view"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], ReportsController.prototype, "stockDiscrepancies", null);
__decorate([
    (0, common_1.Get)("location-stocks"),
    (0, permission_decorator_1.RequireAnyPermission)("reports:view"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], ReportsController.prototype, "locationStocks", null);
exports.ReportsController = ReportsController = __decorate([
    (0, common_1.Controller)("api/reports"),
    __metadata("design:paramtypes", [data_store_1.DataStoreService])
], ReportsController);
