import { Controller, Get, Req, UnauthorizedException } from "@nestjs/common";
import { DataStoreService } from "./data.store";
import type { RequestWithActor } from "./types";
import { RequireAnyPermission } from "./common/permission.decorator";

@Controller("api/dashboard")
export class DashboardController {
  constructor(private readonly store: DataStoreService) {}

  @Get("summary")
  @RequireAnyPermission("dashboard:view")
  summary(@Req() req: RequestWithActor) {
    const actor = req.actor;
    if (!actor) {
      throw new UnauthorizedException({
        message: "Aktor tidak ditemukan.",
        code: "UNAUTHORIZED"
      });
    }
    return this.store.dashboardSummary(actor.role);
  }

  @Get("fast-moving")
  @RequireAnyPermission("dashboard:view")
  fastMoving() {
    return this.store.dashboardFastMoving();
  }

  @Get("slow-moving")
  @RequireAnyPermission("dashboard:view")
  slowMoving() {
    return this.store.dashboardSlowMoving();
  }
}
