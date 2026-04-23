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
exports.StocksController = void 0;
const common_1 = require("@nestjs/common");
const data_store_1 = require("./data.store");
const permission_decorator_1 = require("./common/permission.decorator");
let StocksController = class StocksController {
    constructor(store) {
        this.store = store;
    }
    stocksByLocation() {
        return this.store.getStocksByLocation();
    }
    stocksSummary() {
        return this.store.getStocksSummary();
    }
    skuStocks(skuId) {
        return this.store.getSkuStocks(skuId);
    }
};
exports.StocksController = StocksController;
__decorate([
    (0, common_1.Get)("stocks"),
    (0, permission_decorator_1.RequireAnyPermission)("stocks:view", "sku_lookup:view"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], StocksController.prototype, "stocksByLocation", null);
__decorate([
    (0, common_1.Get)("stocks/summary"),
    (0, permission_decorator_1.RequireAnyPermission)("stocks:view", "sku_lookup:view"),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], StocksController.prototype, "stocksSummary", null);
__decorate([
    (0, common_1.Get)("skus/:id/stocks"),
    (0, permission_decorator_1.RequireAnyPermission)("stocks:view", "sku_lookup:view"),
    __param(0, (0, common_1.Param)("id")),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], StocksController.prototype, "skuStocks", null);
exports.StocksController = StocksController = __decorate([
    (0, common_1.Controller)("api"),
    __metadata("design:paramtypes", [data_store_1.DataStoreService])
], StocksController);
