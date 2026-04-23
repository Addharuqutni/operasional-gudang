import { apiRequest } from "../client";
import { withMockFallback } from "../fallback";
import { mockApi } from "../../mocks/mock-api";
import type { ApiResult } from "../../types/api";
import type { StockByLocationItem, StockSummaryItem } from "../../types/domain";

export const stocksRepository = {
  summary(): Promise<ApiResult<StockSummaryItem[]>> {
    return withMockFallback(
      () => apiRequest<StockSummaryItem[]>({ path: "/api/stocks/summary", method: "GET" }),
      () => mockApi.stockSummary(),
      "stocks.summary"
    );
  },

  byLocation(): Promise<ApiResult<StockByLocationItem[]>> {
    return withMockFallback(
      () => apiRequest<StockByLocationItem[]>({ path: "/api/stocks", method: "GET" }),
      () => mockApi.stockByLocation(),
      "stocks.byLocation"
    );
  },

  skuLocations(skuId: string): Promise<ApiResult<StockByLocationItem[]>> {
    return withMockFallback(
      () => apiRequest<StockByLocationItem[]>({ path: `/api/skus/${skuId}/stocks`, method: "GET" }),
      () => mockApi.stockBySku(skuId),
      "stocks.skuLocations"
    );
  }
};
