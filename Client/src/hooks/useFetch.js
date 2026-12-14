import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Minimal data-fetching hook with loading / error / refetch support
 * and stale-response protection.
 */
export default function useFetch(fetcher, deps = [], { immediate = true } = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);
  const requestId = useRef(0);

  const execute = useCallback(async () => {
    const id = requestId.current + 1;
    requestId.current = id;
    setLoading(true);
    setError(null);
    try {
      const result = await fetcher();
      if (requestId.current === id) setData(result);
      return result;
    } catch (err) {
      if (requestId.current === id) setError(err);
      return null;
    } finally {
      if (requestId.current === id) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    if (immediate) execute();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [execute, immediate]);

  return { data, loading, error, refetch: execute, setData };
}
