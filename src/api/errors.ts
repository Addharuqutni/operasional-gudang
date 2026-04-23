import type { ApiError } from "../types/api";

export function normalizeApiError(error: unknown): ApiError {
  if (typeof error === "object" && error !== null && "status" in error && "message" in error && "code" in error) {
    return error as ApiError;
  }

  if (error instanceof Error) {
    return {
      status: 500,
      message: error.message,
      code: "UNEXPECTED_ERROR"
    };
  }

  return {
    status: 500,
    message: "Unknown error",
    code: "UNKNOWN_ERROR",
    details: error
  };
}

export function createApiError(status: number, message: string, code: string, details?: unknown): ApiError {
  return { status, message, code, details };
}
