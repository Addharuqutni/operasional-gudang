import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Req, UnauthorizedException } from "@nestjs/common";
import { StockOpnameService } from "./stock-opname.service";
import type { RequestWithActor } from "./types";
import { resolveClientIp } from "./common/actor.util";
import { RequireAnyPermission } from "./common/permission.decorator";
import { ERROR_CODES } from "./common/error-codes";
import { UpsertStockOpnameLinesDto } from "./dto/stock-opname.dto";

@Controller("api/stock-opnames")
export class StockOpnameController {
  constructor(private readonly service: StockOpnameService) {}

  @Post()
  @RequireAnyPermission("stock_opname:create")
  create(@Req() req: RequestWithActor) {
    const actor = req.actor;
    if (!actor) {
      throw new UnauthorizedException({
        message: "Aktor tidak ditemukan.",
        code: ERROR_CODES.UNAUTHORIZED
      });
    }
    return this.service.createStockOpname(
      actor,
      resolveClientIp(req)
    );
  }

  @Get()
  @RequireAnyPermission("stock_opname:create", "stock_opname:review", "discrepancy:review")
  sessions() {
    return this.service.listStockOpnameSessions();
  }

  @Get(":id")
  @RequireAnyPermission("stock_opname:create", "stock_opname:review", "discrepancy:review")
  sessionById(@Param("id", ParseUUIDPipe) id: string) {
    return this.service.getStockOpnameSession(id);
  }

  @Post(":id/lines")
  @RequireAnyPermission("stock_opname:create")
  upsertLines(@Param("id", ParseUUIDPipe) id: string, @Body() body: UpsertStockOpnameLinesDto) {
    return this.service.upsertStockOpnameLines(id, body.lines ?? []);
  }

  @Post(":id/submit")
  @RequireAnyPermission("stock_opname:create")
  submit(@Param("id", ParseUUIDPipe) id: string, @Req() req: RequestWithActor) {
    const actor = req.actor;
    if (!actor) {
      throw new UnauthorizedException({
        message: "Aktor tidak ditemukan.",
        code: ERROR_CODES.UNAUTHORIZED
      });
    }
    return this.service.submitStockOpname(
      id,
      actor,
      resolveClientIp(req)
    );
  }

  @Post(":id/close")
  @RequireAnyPermission("stock_opname:review")
  close(@Param("id", ParseUUIDPipe) id: string, @Req() req: RequestWithActor) {
    const actor = req.actor;
    if (!actor) {
      throw new UnauthorizedException({
        message: "Aktor tidak ditemukan.",
        code: ERROR_CODES.UNAUTHORIZED
      });
    }
    return this.service.closeStockOpname(
      id,
      actor,
      resolveClientIp(req)
    );
  }

  @Get(":id/discrepancies")
  @RequireAnyPermission("discrepancy:review", "stock_opname:review")
  discrepancies(@Param("id", ParseUUIDPipe) id: string) {
    return this.service.listStockOpnameDiscrepancies(id);
  }
}
