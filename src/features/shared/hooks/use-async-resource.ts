import { useCallback, useEffect, useRef, useState } from "react";
import type { ApiResult } from "../../../types/api";

interface AsyncResourceState<T> {
  data: T;
  isLoading: boolean;
  error: string | null;
  warning?: string;
  reload: () => Promise<void>;
}

export function useAsyncResource<T>(loader: () => Promise<ApiResult<T>>, initialValue: T): AsyncResourceState<T> {
  const [data, setData] = useState<T>(initialValue);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | undefined>(undefined);

  const loaderRef = useRef(loader);

  useEffect(() => {
    loaderRef.current = loader;
  }, [loader]);

  const load = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const result = await loaderRef.current();
      setData(result.data);
      setWarning(result.warning);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  return {
    data,
    isLoading,
    error,
    warning,
    reload: load
  };
}
