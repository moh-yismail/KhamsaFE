'use client';

import { useEffect, useState } from 'react';
import { errorMessage } from './data-error';

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

export function useAsync<T>(fn: (() => Promise<T>) | null, deps: unknown[]) {
  const [state, setState] = useState<AsyncState<T>>({
    data: null,
    loading: Boolean(fn),
    error: null,
  });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!fn) {
      setState({ data: null, loading: false, error: null });
      return;
    }

    let cancelled = false;
    setState((current) => ({ ...current, loading: true, error: null }));

    fn()
      .then((data) => {
        if (!cancelled) setState({ data, loading: false, error: null });
      })
      .catch((error: unknown) => {
        if (!cancelled) setState({ data: null, loading: false, error: errorMessage(error) });
      });

    return () => {
      cancelled = true;
    };
    // The caller owns the dependency list on purpose.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, version]);

  return {
    ...state,
    reload: () => setVersion((current) => current + 1),
  };
}
