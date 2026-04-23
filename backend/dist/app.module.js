"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const throttler_1 = require("@nestjs/throttler");
const data_store_1 = require("./data.store");
const auth_service_1 = require("./auth.service");
const stock_opname_service_1 = require("./stock-opname.service");
const inventory_service_1 = require("./inventory.service");
const permission_guard_1 = require("./common/permission.guard");
const auth_controller_1 = require("./auth.controller");
const masters_controller_1 = require("./masters.controller");
const stocks_controller_1 = require("./stocks.controller");
const inventory_controller_1 = require("./inventory.controller");
const stock_opname_controller_1 = require("./stock-opname.controller");
const approvals_controller_1 = require("./approvals.controller");
const dashboard_controller_1 = require("./dashboard.controller");
const reports_controller_1 = require("./reports.controller");
const audit_controller_1 = require("./audit.controller");
const health_controller_1 = require("./health.controller");
const request_context_middleware_1 = require("./common/request-context.middleware");
let AppModule = class AppModule {
    configure(consumer) {
        consumer.apply(request_context_middleware_1.RequestContextMiddleware).forRoutes("*");
    }
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [
            throttler_1.ThrottlerModule.forRoot([{
                    ttl: 60000,
                    limit: 100,
                }]),
        ],
        controllers: [
            auth_controller_1.AuthController,
            masters_controller_1.MastersController,
            stocks_controller_1.StocksController,
            inventory_controller_1.InventoryController,
            stock_opname_controller_1.StockOpnameController,
            approvals_controller_1.ApprovalsController,
            dashboard_controller_1.DashboardController,
            reports_controller_1.ReportsController,
            audit_controller_1.AuditController,
            health_controller_1.HealthController
        ],
        providers: [
            data_store_1.DataStoreService,
            auth_service_1.AuthService,
            stock_opname_service_1.StockOpnameService,
            inventory_service_1.InventoryService,
            {
                provide: core_1.APP_GUARD,
                useClass: throttler_1.ThrottlerGuard
            },
            {
                provide: core_1.APP_GUARD,
                useFactory: (reflector, store) => new permission_guard_1.PermissionGuard(reflector, store),
                inject: [core_1.Reflector, data_store_1.DataStoreService]
            }
        ]
    })
], AppModule);
