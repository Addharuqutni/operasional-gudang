import { Body, Controller, ForbiddenException, Get, Param, ParseUUIDPipe, Post, Query, Req, UnauthorizedException } from "@nestjs/common";
import { InventoryService } from './inventory.service';
import type { RequestWithActor } from "./types";
import { resolveClientIp } from "./common/actor.util";
import { RequireAnyPermission } from "./common/permission.decorator";
import { ERROR_CODES } from "./common/error-codes";
import {
  AdjustmentRequestDto,
  InboundDto,
  InventoryTransactionsQueryDto,
  OutboundDto,
  TransferDto
} from "./dto/inventory.dto";

@Controller("api/inventory")
export class InventoryController {
  constructor(private readonly store: InventoryService) {}

  @Post("inbound")
  @RequireAnyPermission("inbound:create")
  createInbound(@Body() payload: InboundDto, @Req() req: RequestWithActor) {
    const actor = req.actor;
    if (!actor) {
      throw new UnauthorizedException({
        message: "Aktor tidak ditemukan.",
        code: ERROR_CODES.UNAUTHORIZED
      });
    }
    return this.store.createInbound(
      payload,
      actor,
      resolveClientIp(req)
    );
  }

  @Post("outbound")
  @RequireAnyPermission("outbound:create")
  createOutbound(@Body() payload: OutboundDto, @Req() req: RequestWithActor) {
    const actor = req.actor;
    if (!actor) {
      throw new UnauthorizedException({
        message: "Aktor tidak ditemukan.",
        code: ERROR_CODES.UNAUTHORIZED
      });
    }
    return this.store.createOutbound(
      payload,
      actor,
      resolveClientIp(req)
    );
  }

  @Post("transfer")
  @RequireAnyPermission("transfer:create")
  createTransfer(@Body() payload: TransferDto, @Req() req: RequestWithActor) {
    const actor = req.actor;
    if (!actor) {
      throw new UnauthorizedException({
        message: "Aktor tidak ditemukan.",
        code: ERROR_CODES.UNAUTHORIZED
      });
    }
    return this.store.createTransfer(
      payload,
      actor,
      resolveClientIp(req)
    );
  }

  @Post("adjustment")
  @RequireAnyPermission("adjustment_request:create")
  createAdjustmentRequest(@Body() payload: AdjustmentRequestDto, @Req() req: RequestWithActor) {
    const actor = req.actor;
    if (!actor) {
      throw new UnauthorizedException({
        message: "Aktor tidak ditemukan.",
        code: ERROR_CODES.UNAUTHORIZED
      });
    }
    return this.store.createAdjustmentRequest(
      payload,
      actor,
      resolveClientIp(req)
    );
  }

  @Get("adjustment-requests")
  @RequireAnyPermission("adjustment_request:create", "master:user:view")
  adjustmentRequests() {
    return this.store.listAdjustmentRequests();
  }

  @Get("transactions")
  @RequireAnyPermission("inventory_transactions:view", "history:inbound:view", "history:outbound:view")
  async transactions(@Query() query: InventoryTransactionsQueryDto, @Req() req: RequestWithActor) {
    const actor = req.actor;
    if (!actor) {
      throw new UnauthorizedException({
        message: "Aktor tidak ditemukan.",
        code: ERROR_CODES.UNAUTHORIZED
      });
    }
    const role = actor.role;
    const type = query.type;
    const normalized = type?.toUpperCase();

    const canViewAll = await this.store.hasPermissionForRole(role, "inventory_transactions:view");
    const canInboundHistory = await this.store.hasPermissionForRole(role, "history:inbound:view");
    const canOutboundHistory = await this.store.hasPermissionForRole(role, "history:outbound:view");

    if (!normalized && !canViewAll) {
      throw new ForbiddenException({
        message: "Akses daftar semua transaksi hanya untuk role dengan izin inventory transactions.",
        code: ERROR_CODES.FORBIDDEN_TRANSACTIONS_SCOPE
      });
    }

    if (normalized === "INBOUND" && !canViewAll && !canInboundHistory) {
      throw new ForbiddenException({
        message: "Role ini tidak memiliki akses ke history inbound.",
        code: ERROR_CODES.FORBIDDEN_TRANSACTIONS_SCOPE
      });
    }

    if (normalized === "OUTBOUND" && !canViewAll && !canOutboundHistory) {
      throw new ForbiddenException({
        message: "Role ini tidak memiliki akses ke history outbound.",
        code: ERROR_CODES.FORBIDDEN_TRANSACTIONS_SCOPE
      });
    }

    if (normalized && !["INBOUND", "OUTBOUND"].includes(normalized) && !canViewAll) {
      throw new ForbiddenException({
        message: "Role ini tidak memiliki akses untuk jenis transaksi tersebut.",
        code: ERROR_CODES.FORBIDDEN_TRANSACTIONS_SCOPE
      });
    }

    return this.store.listTransactions(type);
  }

  @Get("transactions/:id")
  @RequireAnyPermission("inventory_transactions:view", "history:inbound:view", "history:outbound:view")
  transactionById(@Param("id", ParseUUIDPipe) id: string, @Req() req: RequestWithActor) {
    const actor = req.actor;
    if (!actor) {
      throw new UnauthorizedException({
        message: "Aktor tidak ditemukan.",
        code: ERROR_CODES.UNAUTHORIZED
      });
    }
    return this.store.getTransactionById(id, actor.role);
  }

  @Get("picking-list")
  @RequireAnyPermission("picking:view")
  pickingList() {
    return this.store.listPickingList();
  }
}
