import { USE_MOCK_FALLBACK } from "./config";
import { normalizeApiError } from "./errors";
import type { ApiResult } from "../types/api";

function isRecoverableForFallback(status: number, code: string): boolean {
  if (code === "API_NOT_CONFIGURED" || code === "NETWORK_ERROR") {
    return true;
  }

  return status >= 500;
}

export async function withMockFallback<T>(
  apiCall: () => Promise<T>,
  mockCall: () => Promise<T> | T,
  label: string
): Promise<ApiResult<T>> {
  try {
    const data = await apiCall();
    return {
      data,
      fromFallback: false
    };
  } catch (error) {
    const normalized = normalizeApiError(error);
    if (!USE_MOCK_FALLBACK || !isRecoverableForFallback(normalized.status, normalized.code)) {
      throw normalized;
    }

    const data = await mockCall();
    return {
      data,
      fromFallback: true,
      warning: `Using mock fallback for ${label} (${normalized.code})`
    };
  }
}
