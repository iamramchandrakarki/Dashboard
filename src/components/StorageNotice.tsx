import { AlertTriangleIcon, XIcon } from 'lucide-react';
import { useAppStore } from '@/store/app-context';

export function StorageNotice() {
  const { storageWarning, dismissStorageWarning } = useAppStore();

  if (!storageWarning) return null;

  return (
    <div
      role='status'
      aria-live='polite'
      className='flex items-start gap-2.5 rounded-lg border border-amber-600/25 bg-amber-500/[0.08] px-3.5 py-2.5 text-amber-950 dark:border-amber-400/25 dark:text-amber-100'
    >
      <AlertTriangleIcon className='mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-300' />
      <p className='flex-1 text-xs leading-5'>{storageWarning}</p>
      <button
        type='button'
        onClick={dismissStorageWarning}
        className='rounded-sm p-0.5 text-amber-800 hover:bg-amber-500/10 focus-visible:ring-2 focus-visible:ring-amber-600/40 dark:text-amber-200'
        aria-label='Dismiss storage notice'
      >
        <XIcon className='size-3.5' />
      </button>
    </div>
  );
}
