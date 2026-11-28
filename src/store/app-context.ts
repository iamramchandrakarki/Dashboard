import { createContext, useContext } from 'react';
import type { Dispatch } from 'react';
import type { AppData } from '@/data/types';
import type { AppAction } from '@/store/app-reducer';

export type StorageStatus = 'saved' | 'error';

export type AppStoreValue = {
  state: AppData;
  dispatch: Dispatch<AppAction>;
  storageStatus: StorageStatus;
  storageWarning: string | null;
  dismissStorageWarning: () => void;
  resetData: () => void;
};

export const AppStoreContext = createContext<AppStoreValue | null>(null);

export function useAppStore(): AppStoreValue {
  const context = useContext(AppStoreContext);

  if (context === null) {
    throw new Error('useAppStore must be used within an AppStoreProvider');
  }

  return context;
}
