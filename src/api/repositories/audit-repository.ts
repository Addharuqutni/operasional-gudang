import { apiRequest } from "../client";
import { withMockFallback } from "../fallback";
import { mockApi } from "../../mocks/mock-api";
import type { ApiResult } from "../../types/api";
import type { AuditLogItem } from "../../types/domain";

export const auditRepository = {
  list(): Promise<ApiResult<AuditLogItem[]>> {
    return withMockFallback(
      () => apiRequest<AuditLogItem[]>({ path: "/api/audit-logs", method: "GET" }),
      () => mockApi.auditLogs(),
      "audit.logs"
    );
  }
};
