/**
 * Tujuan: HTTP client frontend dengan bearer token, request-id korelasi, dan normalisasi error API.
 * Caller: Semua repository API frontend (`src/api/repositories/*`).
 * Dependensi: config API base URL, error helpers, auth store.
 * Main Functions: apiRequest.
 * Side Effects: Melakukan HTTP call, auto logout saat 401, membaca localStorage auth state.
 */
import { API_BASE_URL } from "./config";
import { createApiError } from "./errors";
import { useAuthStore } from "../store/auth-store";

interface RequestConfig extends RequestInit {
  path: string;
}

interface PersistedAuthShape {
  state?: {
    currentUser?: {
      authToken?: string;
    } | null;
  };
}

function getActorHeaders(): Record<string, string> {
  if (typeof window === "undefined") {
    return {};
  }

  try {
    const raw = window.localStorage.getItem("gudang-auth-store");
    if (!raw) {
      return {};
    }

    const parsed = JSON.parse(raw) as PersistedAuthShape;
    const token = parsed.state?.currentUser?.authToken;
    const headers: Record<string, string> = {};

    if (typeof token === "string" && token.trim()) {
      headers.Authorization = `Bearer ${token.trim()}`;
    }

    return headers;
  } catch {
    return {};
  }
}

function createRequestId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `req-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

export async function apiRequest<T>({ path, headers, ...init }: RequestConfig): Promise<T> {
  if (!API_BASE_URL) {
    throw createApiError(503, "API base URL is not configured", "API_NOT_CONFIGURED");
  }

  const resolvedHeaders: Record<string, string> = {
    "X-Request-Id": createRequestId(),
    ...getActorHeaders(),
    ...(headers as Record<string, string> | undefined)
  };

  if (init.body !== undefined && !("Content-Type" in resolvedHeaders)) {
    resolvedHeaders["Content-Type"] = "application/json";
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers: resolvedHeaders
    });
  } catch (error) {
    throw createApiError(
      0,
      error instanceof Error ? error.message : "Network request failed",
      "NETWORK_ERROR",
      error
    );
  }

  const contentType = response.headers.get("content-type") ?? "";
  const hasJson = contentType.includes("application/json");
  const payload = hasJson ? await response.json() : null;

  if (!response.ok) {
    if (response.status === 401) {
      useAuthStore.getState().logout();
    }
    throw createApiError(response.status, payload?.message ?? "Request failed", payload?.code ?? "API_ERROR", payload);
  }

  return payload as T;
}
