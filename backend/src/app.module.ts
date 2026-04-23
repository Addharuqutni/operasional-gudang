/**
 * Tujuan: Root module backend untuk registrasi controller, provider, guard global, dan middleware request context.
 * Caller: Di-load oleh main.bootstrap melalui NestFactory.create(AppModule).
 * Dependensi: ThrottlerModule, controller domain, service domain, PermissionGuard, RequestContextMiddleware.
 * Main Functions: AppModule.configure.
 * Side Effects: Mengaktifkan rate limiting global, auth guard global, logging request-id middleware.
 */
import { MiddlewareConsumer, Module, NestModule } from "@nestjs/common";
import { APP_GUARD, Reflector } from "@nestjs/core";
import { ThrottlerModule, ThrottlerGuard } from "@nestjs/throttler";
import { DataStoreService } from "./data.store";
import { AuthService } from "./auth.service";
import { StockOpnameService } from "./stock-opname.service";
import { InventoryService } from "./inventory.service";
import { PermissionGuard } from "./common/permission.guard";
import { AuthController } from "./auth.controller";
import { MastersController } from "./masters.controller";
import { StocksController } from "./stocks.controller";
import { InventoryController } from "./inventory.controller";
import { StockOpnameController } from "./stock-opname.controller";
import { ApprovalsController } from "./approvals.controller";
import { DashboardController } from "./dashboard.controller";
import { ReportsController } from "./reports.controller";
import { AuditController } from "./audit.controller";
import { HealthController } from "./health.controller";
import { RequestContextMiddleware } from "./common/request-context.middleware";

@Module({
  imports: [
    ThrottlerModule.forRoot([{
      ttl: 60000,
      limit: 100, // 100 requests per minute globally
    }]),
  ],
  controllers: [
    AuthController,
    MastersController,
    StocksController,
    InventoryController,
    StockOpnameController,
    ApprovalsController,
    DashboardController,
    ReportsController,
    AuditController,
    HealthController
  ],
  providers: [
    DataStoreService,
    AuthService,
    StockOpnameService,
    InventoryService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard
    },
    {
      provide: APP_GUARD,
      useFactory: (reflector: Reflector, store: DataStoreService) => new PermissionGuard(reflector, store),
      inject: [Reflector, DataStoreService]
    }
  ]
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestContextMiddleware).forRoutes("*");
  }
}
