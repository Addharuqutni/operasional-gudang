import { apiRequest } from "../client";
import { withMockFallback } from "../fallback";
import { mockApi } from "../../mocks/mock-api";
import type { ApiResult } from "../../types/api";
import type { ReportItem } from "../../types/domain";

export const reportsRepository = {
  list(): Promise<ApiResult<ReportItem[]>> {
    return withMockFallback(
      () => apiRequest<ReportItem[]>({ path: "/api/reports/inventory-movement", method: "GET" }),
      () => mockApi.reports(),
      "reports.list"
    );
  }
};
