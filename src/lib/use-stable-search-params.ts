import {
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  UNSAFE_NavigationContext,
  useLocation,
  useNavigationType,
  useSearchParams,
  type NavigateOptions,
  type NavigationType,
} from 'react-router-dom';

type SearchParamsUpdate =
  | URLSearchParams
  | ((current: URLSearchParams) => URLSearchParams);

type PendingNavigation = {
  id: number;
  key: string | null;
  pathname: string;
  search: string;
};

type NavigatorLocation = {
  pathname: string;
  search: string;
  key: string;
};

function canonicalizeSearch(search: string): string {
  return new URLSearchParams(search).toString();
}

function readNavigatorLocation(navigator: unknown): NavigatorLocation | null {
  if (
    typeof navigator !== 'object' ||
    navigator === null ||
    !('location' in navigator)
  ) {
    return null;
  }

  const loc = (navigator as { location?: unknown }).location;
  if (typeof loc !== 'object' || loc === null) return null;

  const candidate = loc as {
    pathname?: unknown;
    search?: unknown;
    key?: unknown;
  };

  if (
    typeof candidate.pathname !== 'string' ||
    typeof candidate.search !== 'string' ||
    typeof candidate.key !== 'string'
  ) {
    return null;
  }

  return {
    pathname: candidate.pathname,
    search: candidate.search,
    key: candidate.key,
  };
}

function createSearchParamsStore(
  initialPathname: string,
  initialSearch: string,
  initialKey: string,
) {
  let committedPathname = initialPathname;
  let committedSearch = canonicalizeSearch(initialSearch);
  let committedKey = initialKey;
  let snapshot = committedSearch;
  let nextId = 0;
  let pending: PendingNavigation[] = [];
  const listeners = new Set<() => void>();

  const emitIfChanged = (nextSnapshot: string) => {
    if (snapshot === nextSnapshot) return;
    snapshot = nextSnapshot;
    for (const listener of listeners) {
      listener();
    }
  };

  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  const getSnapshot = () => snapshot;

  const getLatestParams = () => new URLSearchParams(snapshot);

  const beginUpdate = (params: URLSearchParams): number => {
    const nextSearch = params.toString();
    nextId += 1;
    const id = nextId;
    pending.push({
      id,
      key: null,
      pathname: committedPathname,
      search: nextSearch,
    });
    emitIfChanged(nextSearch);
    return id;
  };

  const finalizeUpdate = (
    id: number,
    beforeKey: string | undefined,
    afterKey: string | undefined,
  ) => {
    if (beforeKey === undefined || afterKey === undefined) return;

    if (afterKey === beforeKey) {
      const idx = pending.findIndex((entry) => entry.id === id);
      if (idx !== -1) {
        pending.splice(idx, 1);
      }
      const fallback =
        pending.length > 0
          ? pending[pending.length - 1].search
          : committedSearch;
      emitIfChanged(fallback);
      return;
    }

    const entry = pending.find((item) => item.id === id);
    if (entry) {
      entry.key = afterKey;
    }
  };

  const reconcileLocation = (
    pathname: string,
    search: string,
    key: string,
    navigationType: NavigationType,
  ) => {
    const nextSearch = canonicalizeSearch(search);
    if (
      pathname === committedPathname &&
      key === committedKey &&
      nextSearch === committedSearch
    ) {
      return;
    }

    const pathnameChanged = pathname !== committedPathname;
    const keyChanged = key !== committedKey;

    committedPathname = pathname;
    committedSearch = nextSearch;
    committedKey = key;

    if (pathnameChanged || (keyChanged && navigationType === 'POP')) {
      pending = [];
      emitIfChanged(nextSearch);
      return;
    }

    if (pending.length === 0) {
      emitIfChanged(nextSearch);
      return;
    }

    const keyIndex = pending.findIndex(
      (entry) => entry.key !== null && entry.key === key,
    );
    let idx: number;

    if (keyIndex !== -1) {
      idx = keyIndex;
    } else if (pending.every((entry) => entry.key !== null)) {
      idx = -1;
    } else {
      idx = pending.findIndex((entry) => entry.search === nextSearch);
    }

    if (idx === -1) {
      pending = [];
      emitIfChanged(nextSearch);
      return;
    }

    pending.splice(0, idx + 1);
    if (pending.length === 0) {
      emitIfChanged(nextSearch);
    } else {
      emitIfChanged(pending[pending.length - 1].search);
    }
  };

  const syncFromNavigator = (live: NavigatorLocation | null) => {
    if (live === null) return;
    const activeKey =
      pending.length > 0 ? pending[pending.length - 1].key : committedKey;
    if (live.pathname === committedPathname && live.key === activeKey) {
      return;
    }

    pending = [];
    committedPathname = live.pathname;
    committedKey = live.key;
    committedSearch = canonicalizeSearch(live.search);
    emitIfChanged(committedSearch);
  };

  return {
    subscribe,
    getSnapshot,
    getLatestParams,
    beginUpdate,
    finalizeUpdate,
    reconcileLocation,
    syncFromNavigator,
  };
}

/**
 * React Router wraps history updates in `startTransition` and its functional
 * `setSearchParams` reads from the render closure. Track pending navigations in
 * a per-hook store exposed via `useSyncExternalStore` so consecutive or
 * cross-tick updates compose deterministically without stale intermediate
 * commits overwriting newer pending filter updates.
 */
export function useStableSearchParams(): [
  URLSearchParams,
  (next: SearchParamsUpdate, options?: NavigateOptions) => void,
] {
  const location = useLocation();
  const navigationType = useNavigationType();
  const { navigator } = useContext(UNSAFE_NavigationContext);
  const [, setRouterSearchParams] = useSearchParams();
  const [store] = useState(() =>
    createSearchParamsStore(location.pathname, location.search, location.key),
  );

  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getSnapshot,
  );
  const searchParams = useMemo(() => new URLSearchParams(snapshot), [snapshot]);

  useLayoutEffect(() => {
    store.reconcileLocation(
      location.pathname,
      location.search,
      location.key,
      navigationType,
    );
  }, [store, location.pathname, location.search, location.key, navigationType]);

  useLayoutEffect(() => {
    if (typeof window === 'undefined') return;
    const onPopState = () => {
      store.syncFromNavigator(readNavigatorLocation(navigator));
    };
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('popstate', onPopState);
    };
  }, [store, navigator]);

  const setStableSearchParams = useCallback(
    (next: SearchParamsUpdate, options?: NavigateOptions) => {
      const params = new URLSearchParams(
        typeof next === 'function' ? next(store.getLatestParams()) : next,
      );
      const id = store.beginUpdate(params);
      const beforeKey = readNavigatorLocation(navigator)?.key;
      setRouterSearchParams(params, options);
      const afterKey = readNavigatorLocation(navigator)?.key;
      store.finalizeUpdate(id, beforeKey, afterKey);
    },
    [navigator, setRouterSearchParams, store],
  );

  return [searchParams, setStableSearchParams];
}
