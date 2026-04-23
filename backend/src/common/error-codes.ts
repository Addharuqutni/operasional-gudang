/**
 * Tujuan: Menyediakan konstanta kode error API agar konsisten lintas controller/guard/filter.
 * Caller: Controller, guard, service, dan error filter backend.
 * Dependensi: Tidak ada.
 * Main Functions: Ekspor ERROR_CODES dan type ErrorCode.
 * Side Effects: Tidak ada.
 */
export const ERROR_CODES = {
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  FORBIDDEN_ROLE: "FORBIDDEN_ROLE",
  FORBIDDEN_TRANSACTIONS_SCOPE: "FORBIDDEN_TRANSACTIONS_SCOPE",
  FORBIDDEN_APPROVAL_ROLE: "FORBIDDEN_APPROVAL_ROLE",
  BAD_REQUEST: "BAD_REQUEST",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  INTERNAL_ERROR: "INTERNAL_ERROR",
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS"
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];
