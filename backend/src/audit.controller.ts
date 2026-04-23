/**
 * Tujuan: Menyediakan endpoint pembacaan audit log untuk monitoring aktivitas sistem.
 * Caller: Frontend audit logs page dan tim operasional.
 * Dependensi: DataStoreService, permission decorator, pagination DTO.
 * Main Functions: list, byId.
 * Side Effects: Tidak ada (read-only DB query).
 */
import { Controller, Get, Param, Query } from "@nestjs/common";
import { DataStoreService } from "./data.store";
import { RequireAnyPermission } from "./common/permission.decorator";
import { PaginationQueryDto } from "./dto/pagination.dto";

@Controller("api/audit-logs")
export class AuditController {
  constructor(private readonly store: DataStoreService) {}

  @Get()
  @RequireAnyPermission("audit:view")
  list(@Query() query: PaginationQueryDto) {
    return this.store.listAuditLogs({ offset: query.offset, limit: query.limit });
  }

  @Get(":id")
  @RequireAnyPermission("audit:view")
  byId(@Param("id") id: string) {
    return this.store.getAuditLogById(id);
  }
}
