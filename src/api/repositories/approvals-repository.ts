import { apiRequest } from "../client";
import { withMockFallback } from "../fallback";
import { mockApi } from "../../mocks/mock-api";
import type { ApiResult } from "../../types/api";
import type { ApprovalItem } from "../../types/domain";

export const approvalsRepository = {
  list(): Promise<ApiResult<ApprovalItem[]>> {
    return withMockFallback(
      () => apiRequest<ApprovalItem[]>({ path: "/api/approvals", method: "GET" }),
      () => mockApi.approvals(),
      "approvals.list"
    );
  },

  approve(id: string): Promise<ApiResult<{ status: string }>> {
    return withMockFallback(
      () => apiRequest<{ status: string }>({ path: `/api/approvals/${id}/approve`, method: "POST" }),
      () => mockApi.approve(id),
      "approvals.approve"
    );
  },

  reject(id: string): Promise<ApiResult<{ status: string }>> {
    return withMockFallback(
      () => apiRequest<{ status: string }>({ path: `/api/approvals/${id}/reject`, method: "POST" }),
      () => mockApi.reject(id),
      "approvals.reject"
    );
  }
};
