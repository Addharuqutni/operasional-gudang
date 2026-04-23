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
exports.InventoryService = void 0;
const common_1 = require("@nestjs/common");
const data_store_1 = require("./data.store");
let InventoryService = class InventoryService {
    constructor(store) {
        this.store = store;
    }
    createInbound(payload, actor, ip) {
        return this.store.createInbound(payload, actor, ip);
    }
    createOutbound(payload, actor, ip) {
        return this.store.createOutbound(payload, actor, ip);
    }
    createTransfer(payload, actor, ip) {
        return this.store.createTransfer(payload, actor, ip);
    }
    createAdjustmentRequest(payload, actor, ip) {
        return this.store.createAdjustmentRequest(payload, actor, ip);
    }
    listAdjustmentRequests() {
        return this.store.listAdjustmentRequests();
    }
    async hasPermissionForRole(role, permission) {
        return this.store.hasPermissionForRole(role, permission);
    }
    listTransactions(type) {
        return this.store.listTransactions(type);
    }
    getTransactionById(id, role) {
        return this.store.getTransactionById(id, role);
    }
    listPickingList() {
        return this.store.listPickingList();
    }
};
exports.InventoryService = InventoryService;
exports.InventoryService = InventoryService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [data_store_1.DataStoreService])
], InventoryService);
