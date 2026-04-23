export interface ApiError {
  status: number;
  message: string;
  code: string;
  details?: unknown;
}

export interface ApiResult<T> {
  data: T;
  fromFallback: boolean;
  warning?: string;
}
