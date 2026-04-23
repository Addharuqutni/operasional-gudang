/**
 * Tujuan: Menyediakan endpoint antrian approval untuk review, approve, dan reject discrepancy/adjustment.
 * Caller: Frontend approvals page dan dashboard admin.
 * Dependensi: DataStoreService, permission decorator, actor util, pagination DTO.
 * Main Functions: list, byId, approve, reject.
 * Side Effects: Update status approval, potensi rekonsiliasi stok, tulis audit log via store.
 */
import { Controller, ForbiddenException, Get, Param, ParseUUIDPipe, Post, Query, Req, UnauthorizedException } from "@nestjs/common";
import { DataStoreService } from "./data.store";
import type { RequestWithActor } from "./types";
import { resolveClientIp } from "./common/actor.util";
import { RequireAnyPermission } from "./common/permission.decorator";
import { PaginationQueryDto } from "./dto/pagination.dto";
import { ERROR_CODES } from "./common/error-codes";

@Controller("api/approvals")
export class ApprovalsController {
  constructor(private readonly store: DataStoreService) {}

  @Get()
  @RequireAnyPermission("approval:review")
  list(@Query() query: PaginationQueryDto) {
    return this.store.listApprovals({ offset: query.offset, limit: query.limit });
  }

  @Get(":id")
  @RequireAnyPermission("approval:review")
  byId(@Param("id", ParseUUIDPipe) id: string) {
    return this.store.getApprovalById(id);
  }

  @Post(":id/approve")
  @RequireAnyPermission("approval:review")
  approve(@Param("id", ParseUUIDPipe) id: string, @Req() req: RequestWithActor) {
    const actor = req.actor;
    if (!actor) {
      throw new UnauthorizedException({
        message: "Aktor tidak ditemukan.",
        code: ERROR_CODES.UNAUTHORIZED
      });
    }
    if (actor.role !== "SUPER_ADMIN") {
      throw new ForbiddenException({
        message: "Hanya Super Admin yang dapat approve.",
        code: ERROR_CODES.FORBIDDEN_APPROVAL_ROLE
      });
    }
    return this.store.approve(id, actor, resolveClientIp(req));
  }

  @Post(":id/reject")
  @RequireAnyPermission("approval:review")
  reject(@Param("id", ParseUUIDPipe) id: string, @Req() req: RequestWithActor) {
    const actor = req.actor;
    if (!actor) {
      throw new UnauthorizedException({
        message: "Aktor tidak ditemukan.",
        code: ERROR_CODES.UNAUTHORIZED
      });
    }
    if (actor.role !== "SUPER_ADMIN") {
      throw new ForbiddenException({
        message: "Hanya Super Admin yang dapat reject.",
        code: ERROR_CODES.FORBIDDEN_APPROVAL_ROLE
      });
    }
    return this.store.reject(id, actor, resolveClientIp(req));
  }
}
