import { useState } from 'react';
import { DatabaseIcon, MonitorIcon, MoonIcon, RotateCcwIcon, SunIcon } from 'lucide-react';
import { PageHeader } from '@/components/Page';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/components/theme-context';
import { THEMES, type Theme } from '@/lib/theme';
import { DATA_STORAGE_KEY } from '@/lib/storage';
import { useAppStore } from '@/store/app-context';
import { cn } from '@/lib/utils';

const THEME_OPTIONS: readonly {
  value: Theme;
  label: string;
  description: string;
  Icon: typeof SunIcon;
}[] = [
  { value: 'light', label: 'Light', description: 'Bright workspace', Icon: SunIcon },
  { value: 'dark', label: 'Dark', description: 'Low-light workspace', Icon: MoonIcon },
  { value: 'system', label: 'System', description: 'Match device setting', Icon: MonitorIcon },
];

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const { state, storageStatus, resetData } = useAppStore();
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const handleReset = () => {
    resetData();
    setConfirmingReset(false);
    setResetMessage('Demonstration data restored to the sample dataset.');
  };

  return (
    <div className='space-y-6'>
      <PageHeader
        eyebrow='Workspace'
        title='Settings'
        description='Appearance and local data controls for this frontend-only demonstration workspace.'
      />

      <section className='rounded-xl border bg-card shadow-xs'>
        <div className='border-b px-5 py-4'>
          <h2 className='text-sm font-semibold'>Appearance</h2>
          <p className='mt-1 text-xs text-muted-foreground'>
            Choose how the console looks. The preference is stored in this browser.
          </p>
        </div>
        <div className='p-5'>
          <fieldset>
            <legend className='sr-only'>Color theme</legend>
            <div className='grid gap-2 sm:grid-cols-3'>
              {THEME_OPTIONS.map((option) => {
                const selected = theme === option.value;

                return (
                  <button
                    key={option.value}
                    type='button'
                    onClick={() => setTheme(option.value)}
                    aria-pressed={selected}
                    className={cn(
                      'flex items-start gap-3 rounded-lg border p-3.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      selected
                        ? 'border-primary/40 bg-primary/[0.06]'
                        : 'border-border bg-background hover:bg-accent/60',
                    )}
                  >
                    <span
                      className={cn(
                        'mt-0.5 grid size-8 shrink-0 place-items-center rounded-md border',
                        selected ? 'border-primary/20 bg-primary/10 text-primary' : 'bg-muted text-muted-foreground',
                      )}
                    >
                      <option.Icon className='size-4' />
                    </span>
                    <span>
                      <span className='block text-xs font-medium'>{option.label}</span>
                      <span className='mt-0.5 block text-[11px] text-muted-foreground'>{option.description}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
          <p className='mt-3 text-[11px] text-muted-foreground'>
            Available themes: {THEMES.join(', ')}.
          </p>
        </div>
      </section>

      <section className='rounded-xl border bg-card shadow-xs'>
        <div className='flex flex-col gap-3 border-b px-5 py-4 sm:flex-row sm:items-start sm:justify-between'>
          <div>
            <h2 className='text-sm font-semibold'>Data &amp; storage</h2>
            <p className='mt-1 text-xs text-muted-foreground'>
              Vendors, assessments and preferences are stored in this browser using versioned local storage.
            </p>
          </div>
          <span
            className={cn(
              'inline-flex w-fit items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium',
              storageStatus === 'saved'
                ? 'border-emerald-600/20 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/20 dark:text-emerald-300'
                : 'border-amber-600/25 bg-amber-500/10 text-amber-700 dark:border-amber-400/25 dark:text-amber-300',
            )}
          >
            <span aria-hidden='true' className='size-1.5 rounded-full bg-current' />
            {storageStatus === 'saved' ? 'Saved locally' : 'Storage unavailable'}
          </span>
        </div>
        <div className='space-y-4 p-5'>
          <dl className='grid gap-3 text-xs sm:grid-cols-3'>
            <div className='rounded-lg bg-muted/40 p-3'>
              <dt className='text-muted-foreground'>Vendors</dt>
              <dd className='mt-1 text-base font-semibold tabular-nums'>{state.vendors.length}</dd>
            </div>
            <div className='rounded-lg bg-muted/40 p-3'>
              <dt className='text-muted-foreground'>Assessments</dt>
              <dd className='mt-1 text-base font-semibold tabular-nums'>{state.assessments.length}</dd>
            </div>
            <div className='rounded-lg bg-muted/40 p-3'>
              <dt className='text-muted-foreground'>Storage key</dt>
              <dd className='mt-1 font-mono text-[11px]'>{DATA_STORAGE_KEY}</dd>
            </div>
          </dl>

          <div className='rounded-lg border border-amber-600/20 bg-amber-500/[0.06] p-4 dark:border-amber-400/20'>
            <div className='flex items-start gap-2.5'>
              <RotateCcwIcon className='mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-300' />
              <div className='flex-1'>
                <p className='text-xs font-medium'>Reset demonstration data</p>
                <p className='mt-1 text-[11px] leading-5 text-muted-foreground'>
                  This clears local vendor and assessment changes and restores the original sample dataset.
                </p>

                {confirmingReset ? (
                  <div
                    role='group'
                    aria-label='Confirm demonstration data reset'
                    className='mt-3 flex flex-wrap gap-2'
                  >
                    <Button type='button' variant='destructive' size='sm' onClick={handleReset}>
                      Yes, reset data
                    </Button>
                    <Button
                      type='button'
                      variant='outline'
                      size='sm'
                      onClick={() => setConfirmingReset(false)}
                    >
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button
                    type='button'
                    variant='outline'
                    size='sm'
                    className='mt-3'
                    onClick={() => {
                      setResetMessage(null);
                      setConfirmingReset(true);
                    }}
                  >
                    Reset demonstration data
                  </Button>
                )}
              </div>
            </div>
          </div>

          {resetMessage && (
            <p role='status' className='text-xs text-emerald-700 dark:text-emerald-300'>
              {resetMessage}
            </p>
          )}
        </div>
      </section>

      <section className='rounded-xl border bg-card shadow-xs'>
        <div className='border-b px-5 py-4'>
          <h2 className='text-sm font-semibold'>About this workspace</h2>
        </div>
        <div className='space-y-3 p-5 text-xs leading-5 text-muted-foreground'>
          <div className='flex items-start gap-2.5'>
            <DatabaseIcon className='mt-0.5 size-4 shrink-0' />
            <p>
              Vendor Risk Console is a frontend-only demonstration. It has no authentication,
              backend service, telemetry or paid API integration.
            </p>
          </div>
          <div className='flex items-start gap-2.5'>
            <MonitorIcon className='mt-0.5 size-4 shrink-0' />
            <p>
              Vendor ratings and assessment findings are simulated. Do not use this dataset to
              make real security or procurement decisions.
            </p>
          </div>
          <p className='border-t pt-3 font-mono text-[11px]'>Vendor Risk Console · v0.1.0</p>
        </div>
      </section>
    </div>
  );
}
