import { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { createSeedData } from '@/data/seed';
import { clearAppData, loadAppData, saveAppData } from '@/lib/storage';
import { appReducer } from '@/store/app-reducer';
import { AppStoreContext, type StorageStatus } from '@/store/app-context';

type StorageUiState = {
  status: StorageStatus;
  warning: string | null;
};

type StorageAction =
  | { type: 'save/success' }
  | { type: 'save/error'; message: string }
  | { type: 'warning/set'; message: string }
  | { type: 'warning/clear' }
  | { type: 'warning/dismiss' };

function storageUiReducer(state: StorageUiState, action: StorageAction): StorageUiState {
  switch (action.type) {
    case 'save/success':
      if (state.status === 'saved') return state;
      return { status: 'saved', warning: null };
    case 'save/error':
      return { status: 'error', warning: action.message };
    case 'warning/set':
      return { ...state, warning: action.message };
    case 'warning/clear':
      return state.warning === null ? state : { ...state, warning: null };
    case 'warning/dismiss':
      return state.warning === null ? state : { ...state, warning: null };
  }
}

export function AppStoreProvider({ children }: { children: React.ReactNode }) {
  const [initial] = useState(loadAppData);
  const [state, dispatch] = useReducer(appReducer, initial.data);
  const [storageUi, storageDispatch] = useReducer(storageUiReducer, {
    status: 'saved',
    warning: initial.warning,
  });

  useEffect(() => {
    const result = saveAppData(state);

    if (result.ok) {
      storageDispatch({ type: 'save/success' });
      return;
    }

    storageDispatch({ type: 'save/error', message: result.message });
  }, [state]);

  const dismissStorageWarning = useCallback(() => {
    storageDispatch({ type: 'warning/dismiss' });
  }, []);

  const resetData = useCallback(() => {
    const cleared = clearAppData();
    dispatch({ type: 'data/reset', data: createSeedData() });

    if (!cleared) {
      storageDispatch({
        type: 'warning/set',
        message:
          'The demonstration data was reset for this session, but stored data could not be cleared.',
      });
    } else {
      storageDispatch({ type: 'warning/clear' });
    }
  }, []);

  const value = useMemo(
    () => ({
      state,
      dispatch,
      storageStatus: storageUi.status,
      storageWarning: storageUi.warning,
      dismissStorageWarning,
      resetData,
    }),
    [state, storageUi.status, storageUi.warning, dismissStorageWarning, resetData],
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
}
