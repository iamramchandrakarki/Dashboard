import { useCallback, useLayoutEffect, useRef } from 'react';
import {
  useLocation,
  useSearchParams,
  type NavigateOptions,
} from 'react-router-dom';

type SearchParamsUpdate =
  | URLSearchParams
  | ((current: URLSearchParams) => URLSearchParams);

/**
 * React Router's functional `setSearchParams` reads from the render closure.
 * Two updates in the same tick (for example selecting a filter then typing)
 * can therefore overwrite each other. Keep the latest URL params in a ref
 * and adopt committed location changes in an effect, so consecutive updates
 * compose without writing refs during render.
 */
export function useStableSearchParams(): [
  URLSearchParams,
  (next: SearchParamsUpdate, options?: NavigateOptions) => void,
] {
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const latestRef = useRef(new URLSearchParams(searchParams));
  const committedRef = useRef(location.search);

  useLayoutEffect(() => {
    if (committedRef.current === location.search) return;
    committedRef.current = location.search;
    latestRef.current = new URLSearchParams(location.search);
  }, [location.search]);

  const setStableSearchParams = useCallback(
    (next: SearchParamsUpdate, options?: NavigateOptions) => {
      const params = new URLSearchParams(
        typeof next === 'function' ? next(latestRef.current) : next,
      );
      latestRef.current = params;
      setSearchParams(params, options);
    },
    [setSearchParams],
  );

  return [searchParams, setStableSearchParams];
}
