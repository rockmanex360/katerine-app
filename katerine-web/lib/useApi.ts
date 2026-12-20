"use client";

import { useEffect, useRef, useState } from "react";

interface UseApiResult<T> {
  data: T | null;
  error: Error | null;
  loading: boolean;
  /** Runs the request again, showing the loading state meanwhile. */
  retry: () => void;
}

export function useApi<T>(fetcher: () => Promise<T>, deps: unknown[] = []): UseApiResult<T> {
  const [state, setState] = useState<Omit<UseApiResult<T>, "retry">>({ data: null, error: null, loading: true });
  const [attempt, setAttempt] = useState(0);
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
  }, [...deps, attempt]);

  const retry = () => {
    setState({ data: null, error: null, loading: true });
    setAttempt((n) => n + 1);
  };

  return { ...state, retry };
}
