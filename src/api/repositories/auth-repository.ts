import { apiRequest } from "../client";
import { withMockFallback } from "../fallback";
import { mockApi } from "../../mocks/mock-api";
import type { ApiResult } from "../../types/api";
import type { Role } from "../../constants/roles";
import type { AuthMe, LoginPayload } from "../../types/domain";

export const authRepository = {
  login(payload: LoginPayload): Promise<ApiResult<AuthMe>> {
    return withMockFallback(
      () => apiRequest<AuthMe>({ path: "/api/auth/login", method: "POST", body: JSON.stringify(payload) }),
      () => mockApi.login(payload),
      "auth.login"
    );
  },

  me(roleHint?: Role): Promise<ApiResult<AuthMe>> {
    return withMockFallback(
      () => apiRequest<AuthMe>({ path: "/api/auth/me", method: "GET" }),
      () => mockApi.me(roleHint),
      "auth.me"
    );
  },

  logout(): Promise<ApiResult<{ ok: boolean }>> {
    return withMockFallback(
      () => apiRequest<{ ok: boolean }>({ path: "/api/auth/logout", method: "POST" }),
      async () => ({ ok: true }),
      "auth.logout"
    );
  }
};
