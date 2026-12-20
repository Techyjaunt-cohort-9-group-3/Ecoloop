import { useCallback, useEffect, useState } from "react";
import { apiRequest } from "../services/api";

/**
 * GETs `path` and re-fetches whenever it changes (e.g. when a filter
 * changes the query string).
 *
 * `loading` is derived from which request the stored data belongs to, so a
 * new path shows the loading state right away and a slow, outdated response
 * can never overwrite a newer one.
 *
 * - `reload()` repeats the request (used by retry buttons).
 * - `mutate(fn)` updates the stored response in place after a write.
 */
export function useApi(path) {
  const [reloadToken, setReloadToken] = useState(0);
  const [state, setState] = useState({ key: null, data: null, error: "" });
  const key = `${reloadToken}:${path}`;

  useEffect(() => {
    let cancelled = false;
    const requestKey = `${reloadToken}:${path}`;

    apiRequest(path).then(
      (data) => {
        if (!cancelled) setState({ key: requestKey, data, error: "" });
      },
      (err) => {
        if (cancelled) return;
        setState((prev) => ({
          key: requestKey,
          data: prev.data,
          error: err?.message || "Could not load data.",
        }));
      },
    );

    return () => {
      cancelled = true;
    };
  }, [path, reloadToken]);

  const reload = useCallback(() => setReloadToken((token) => token + 1), []);

  const mutate = useCallback(
    (update) => setState((prev) => ({ ...prev, data: update(prev.data) })),
    [],
  );

  const settled = state.key === key;

  return {
    data: settled ? state.data : null,
    error: settled ? state.error : "",
    loading: !settled,
    reload,
    mutate,
  };
}

/** Accepted materials from GET /materials, for filters and labels ([] until loaded). */
export function useMaterialOptions() {
  const { data } = useApi("/materials");
  return Array.isArray(data?.materials) ? data.materials : [];
}
