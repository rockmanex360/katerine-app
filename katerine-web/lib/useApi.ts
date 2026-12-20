"use client";

import { useEffect, useRef, useState } from "react";

interface UseApiResult<T> {
  data: T | null;
  error: Error | null;
  loading: boolean;
}

export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[] = []): UseApiResult<T> {
  const [state, setState] = useState<UseApiResult<T>>({ data: null, error: null, loading: true });
  const requestId = useRef(0);

  useEffect(() => {
    const id = ++requestId.current;
    fetcher()
      .then((result) => {
        if (requestId.current === id) setState({ data: result, error: null, loading: false });
      })
      .catch((err: unknown) => {
        if (requestId.current === id) {
          setState({
            data: null,
            error: err instanceof Error ? err : new Error("Request failed"),
            loading: false,
          });
        }
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return state;
}
