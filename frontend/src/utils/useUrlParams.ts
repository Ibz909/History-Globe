import { useCallback, useEffect, useRef } from 'react';
import { useSearchParams, type NavigateOptions } from 'react-router';

type Update = (prev: URLSearchParams) => URLSearchParams;

/**
 * useSearchParams, but each update builds on the latest written URL. React Router passes an
 * update the params of the last render, so two writes before a re-render (e.g. a journey step,
 * then the camera settling) would otherwise undo each other.
 */
export function useUrlParams() {
  const [searchParams, setSearchParams] = useSearchParams();
  const latest = useRef(searchParams);
  useEffect(() => {
    latest.current = searchParams; // navigation (Back/Forward, links) wins
  }, [searchParams]);
  const update = useCallback(
    (fn: Update, options?: NavigateOptions) => {
      const next = fn(new URLSearchParams(latest.current));
      latest.current = next;
      setSearchParams(next, options);
    },
    [setSearchParams],
  );
  return [searchParams, update] as const;
}
