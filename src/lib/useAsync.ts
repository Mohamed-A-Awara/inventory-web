import { useCallback, useEffect, useState } from 'react';
import { ApiError } from './api';

/**
 * Runs one async loader and tracks its three states. `reload` is what the
 * pages call after a write, so every screen refreshes from the server instead
 * of guessing what the new state is.
 */
export function useAsync<T>(loader: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const run = useCallback(loader, deps);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    run()
      .then((result) => {
        if (!cancelled) setData(result);
      })
      .catch((caught: unknown) => {
        if (cancelled) return;
        const message =
          caught instanceof ApiError
            ? caught.status === 0
              ? 'network'
              : caught.message
            : 'error';
        setError(message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [run, tick]);

  return { data, loading, error, reload: () => setTick((value) => value + 1) };
}
