import { useEffect, useState } from 'react';
import {
  DatabaseIcon,
  MonitorIcon,
  MoonIcon,
  RotateCcwIcon,
  SlidersHorizontalIcon,
  SunIcon,
} from 'lucide-react';
import { PageHeader } from '@/components/Page';
import { Button } from '@/components/ui/button';
import { useTheme } from '@/components/theme-context';
import {
  ASSESSMENT_STATUSES,
  ASSESSMENT_STATUS_LABELS,
  CRITICALITY_LABELS,
  CRITICALITY_TIERS,
  DENSITY_OPTIONS,
  REGIONS,
  type AssessmentStatus,
  type CriticalityTier,
  type Density,
  type PageSize,
  type Preferences,
  type Region,
} from '@/data/types';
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

const DENSITY_LABELS: Record<Density, { label: string; description: string }> = {
  comfortable: { label: 'Comfortable', description: 'Roomier table rows' },
  compact: { label: 'Compact', description: 'More rows in view' },
};

const PAGE_SIZES: readonly PageSize[] = [10, 25, 50];
const FIELD_CLASS =
  'mt-1.5 h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs shadow-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30';

function CapacityField({
  value,
  onCommit,
}: {
  value: number;
  onCommit: (value: number) => void;
}) {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  return (
    <input
      id='setting-capacity'
      type='number'
      min={1}
      max={100}
      step={1}
      className={FIELD_CLASS}
      value={draft}
      onChange={(event) => {
        const next = event.target.value;
        setDraft(next);
        const capacity = Number(next);
        if (
          next.trim().length > 0 &&
          Number.isInteger(capacity) &&
          capacity >= 1 &&
          capacity <= 100
        ) {
          onCommit(capacity);
        }
      }}
      onBlur={() => {
        const capacity = Number(draft);
        if (
          draft.trim().length === 0 ||
          !Number.isInteger(capacity) ||
          capacity < 1 ||
          capacity > 100
        ) {
          setDraft(String(value));
        }
      }}
    />
  );
}

function SettingField({
  id,
  label,
  description,
  children,
}: {
  id: string;
  label: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className='min-w-0'>
      <label htmlFor={id} className='text-xs font-medium'>
        {label}
      </label>
      <p className='mt-0.5 text-[11px] leading-4 text-muted-foreground'>{description}</p>
      {children}
    </div>
  );
}

export default function SettingsPage() {
  const { theme, setTheme, persistenceFailed } = useTheme();
  const {
    state,
    dispatch,
    storageStatus,
    storageWarning,
    resetData,
  } = useAppStore();
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const preferences = state.preferences;

  const updatePreferences = (changes: Partial<Preferences>) => {
    dispatch({ type: 'preferences/update', changes });
    setResetMessage(null);
  };

  const handleReset = () => {
    resetData();
    setTheme('system');
    setConfirmingReset(false);
    setResetMessage(
      'Demonstration data and workspace preferences were restored. Appearance returned to the system theme.',
    );
  };

  return (
    <div className='space-y-6'>
      <PageHeader
        eyebrow='Workspace'
        title='Settings'
        description='Appearance, saved defaults and local data controls for this frontend-only demonstration workspace.'
      />

      {(storageStatus === 'error' || persistenceFailed) && (
        <div
          role='alert'
          className='rounded-lg border border-amber-600/25 bg-amber-500/[0.08] px-4 py-3 text-xs leading-5 text-amber-950 dark:border-amber-400/25 dark:text-amber-100'
        >
          <p className='font-medium'>Changes could not be saved in this browser.</p>
          <p className='mt-1 text-amber-900/80 dark:text-amber-100/80'>
            {storageWarning ??
              'They remain available for this session, but will be lost when the page closes.'}
          </p>
        </div>
      )}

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
                        selected
                          ? 'border-primary/20 bg-primary/10 text-primary'
                          : 'bg-muted text-muted-foreground',
                      )}
                    >
                      <option.Icon className='size-4' />
                    </span>
                    <span>
                      <span className='block text-xs font-medium'>{option.label}</span>
                      <span className='mt-0.5 block text-[11px] text-muted-foreground'>
                        {option.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
          <p className='mt-3 text-[11px] text-muted-foreground'>
            Available themes: {THEMES.join(', ')}. Motion follows your system reduced-motion setting.
          </p>
        </div>
      </section>

      <section className='rounded-xl border bg-card shadow-xs'>
        <div className='border-b px-5 py-4'>
          <div className='flex items-center gap-2'>
            <SlidersHorizontalIcon className='size-4 text-muted-foreground' />
            <h2 className='text-sm font-semibold'>Workspace preferences</h2>
          </div>
          <p className='mt-1 text-xs text-muted-foreground'>
            Changes save automatically in this browser and apply across the workspace.
          </p>
        </div>

        <div className='grid gap-5 p-5 sm:grid-cols-2 xl:grid-cols-4'>
          <fieldset className='min-w-0'>
            <legend className='text-xs font-medium'>Table density</legend>
            <p className='mt-0.5 text-[11px] leading-4 text-muted-foreground'>
              Adjust row height in data tables.
            </p>
            <div className='mt-2 grid grid-cols-2 gap-2'>
              {DENSITY_OPTIONS.map((density) => (
                <button
                  key={density}
                  type='button'
                  aria-pressed={preferences.density === density}
                  onClick={() => updatePreferences({ density })}
                  className={cn(
                    'rounded-md border px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    preferences.density === density
                      ? 'border-primary/40 bg-primary/[0.06]'
                      : 'bg-background hover:bg-accent/60',
                  )}
                >
                  <span className='block text-[11px] font-medium'>
                    {DENSITY_LABELS[density].label}
                  </span>
                  <span className='mt-0.5 block text-[10px] text-muted-foreground'>
                    {DENSITY_LABELS[density].description}
                  </span>
                </button>
              ))}
            </div>
          </fieldset>

          <SettingField
            id='setting-page-size'
            label='Rows per page'
            description='Default directory page size.'
          >
            <select
              id='setting-page-size'
              className={FIELD_CLASS}
              value={preferences.pageSize}
              onChange={(event) =>
                updatePreferences({ pageSize: Number(event.target.value) as PageSize })
              }
            >
              {PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size} rows
                </option>
              ))}
            </select>
          </SettingField>

          <SettingField
            id='setting-capacity'
            label='Monitoring capacity'
            description='Vendors the overview expects to monitor (1–100).'
          >
            <CapacityField
              value={preferences.monitoringCapacity}
              onCommit={(capacity) => updatePreferences({ monitoringCapacity: capacity })}
            />
          </SettingField>

          <div className='min-w-0 rounded-md bg-muted/40 p-3 text-[11px] leading-5 text-muted-foreground'>
            <p className='font-medium text-foreground'>Storage status</p>
            <p className='mt-0.5'>
              {storageStatus === 'saved'
                ? 'Preferences and workspace data are saved locally.'
                : 'Preferences are active for this session but could not be saved.'}
            </p>
          </div>
        </div>

        <div className='border-t p-5'>
          <h3 className='text-xs font-semibold'>Saved directory defaults</h3>
          <p className='mt-1 text-[11px] leading-5 text-muted-foreground'>
            These values apply when a directory URL does not specify its own filters.
            Clearing filters returns to these defaults.
          </p>
          <div className='mt-4 grid gap-5 sm:grid-cols-3'>
            <SettingField
              id='setting-default-region'
              label='Default vendor region'
              description='Starting region for the vendor directory.'
            >
              <select
                id='setting-default-region'
                className={FIELD_CLASS}
                value={preferences.defaultRegion}
                onChange={(event) =>
                  updatePreferences({
                    defaultRegion: event.target.value as Region | 'all',
                  })
                }
              >
                <option value='all'>All regions</option>
                {REGIONS.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
            </SettingField>
            <SettingField
              id='setting-default-criticality'
              label='Default vendor criticality'
              description='Starting criticality filter for vendors.'
            >
              <select
                id='setting-default-criticality'
                className={FIELD_CLASS}
                value={preferences.defaultCriticality}
                onChange={(event) =>
                  updatePreferences({
                    defaultCriticality: event.target.value as CriticalityTier | 'all',
                  })
                }
              >
                <option value='all'>All tiers</option>
                {CRITICALITY_TIERS.map((tier) => (
                  <option key={tier} value={tier}>
                    {CRITICALITY_LABELS[tier]}
                  </option>
                ))}
              </select>
            </SettingField>
            <SettingField
              id='setting-default-assessment-status'
              label='Default assessment outcome'
              description='Starting outcome filter for assessments.'
            >
              <select
                id='setting-default-assessment-status'
                className={FIELD_CLASS}
                value={preferences.defaultAssessmentStatus}
                onChange={(event) =>
                  updatePreferences({
                    defaultAssessmentStatus: event.target.value as
                      | AssessmentStatus
                      | 'all',
                  })
                }
              >
                <option value='all'>All outcomes</option>
                {ASSESSMENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {ASSESSMENT_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
            </SettingField>
          </div>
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
              <dd className='mt-1 text-base font-semibold tabular-nums'>
                {state.assessments.length}
              </dd>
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
                  This clears local vendor and assessment changes, restores the original sample
                  dataset and returns workspace preferences and appearance to their defaults.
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
