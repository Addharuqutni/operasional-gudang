import { apiRequest } from "../client";
import { withMockFallback } from "../fallback";
import { mockApi } from "../../mocks/mock-api";
import type { ApiResult } from "../../types/api";
import type { StockOpnameSession } from "../../types/domain";

export const stockOpnameRepository = {
  sessions(): Promise<ApiResult<StockOpnameSession[]>> {
    return withMockFallback(
      () => apiRequest<StockOpnameSession[]>({ path: "/api/stock-opnames", method: "GET" }),
      () => mockApi.stockOpnameSessions(),
      "stock_opname.sessions"
    );
  },

  submit(sessionId: string): Promise<ApiResult<{ status: string }>> {
    return withMockFallback(
      () => apiRequest<{ status: string }>({ path: `/api/stock-opnames/${sessionId}/submit`, method: "POST" }),
      () => mockApi.submitStockOpname(sessionId),
      "stock_opname.submit"
    );
  }
};
