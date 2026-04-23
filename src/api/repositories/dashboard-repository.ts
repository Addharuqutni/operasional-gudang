import { apiRequest } from "../client";
import { withMockFallback } from "../fallback";
import { mockApi } from "../../mocks/mock-api";
import type { ApiResult } from "../../types/api";
import type { DashboardMetric } from "../../types/domain";
import type { Role } from "../../constants/roles";

export const dashboardRepository = {
  summary(role: Role): Promise<ApiResult<DashboardMetric[]>> {
    return withMockFallback(
      () => apiRequest<DashboardMetric[]>({ path: "/api/dashboard/summary", method: "GET" }),
      () => mockApi.dashboard(role),
      "dashboard.summary"
    );
  }
};
