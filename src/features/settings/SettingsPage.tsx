import { useEffect, useState, type ReactNode } from 'react';
import {
  CheckIcon,
  DatabaseIcon,
  MonitorIcon,
  MoonIcon,
  RotateCcwIcon,
  SunIcon,
} from 'lucide-react';
import { PageHeader } from '@/components/Page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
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
  swatch: string;
}[] = [
  {
    value: 'light',
    label: 'Light',
    description: 'Bright workspace',
    Icon: SunIcon,
    swatch: 'bg-[#f5f7fa] border-[#dce1ea]',
  },
  {
    value: 'dark',
    label: 'Dark',
    description: 'Low-light workspace',
    Icon: MoonIcon,
    swatch: 'bg-[#121620] border-[#293142]',
  },
  {
    value: 'system',
    label: 'System',
    description: 'Match device setting',
    Icon: MonitorIcon,
    swatch:
      'bg-[linear-gradient(135deg,#f5f7fa_50%,#121620_50%)] border-border',
  },
];

const DENSITY_LABELS: Record<Density, { label: string; description: string }> =
  {
    comfortable: { label: 'Comfortable', description: 'Roomier table rows' },
    compact: { label: 'Compact', description: 'More rows in view' },
  };

const PAGE_SIZES: readonly PageSize[] = [10, 25, 50];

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
    <Input
      id='setting-capacity'
      type='number'
      min={1}
      max={100}
      step={1}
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

function SettingSection({
  title,
  description,
  badge,
  children,
}: {
  title: string;
  description: string;
  badge?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className='grid gap-4 border-t pt-6 first:border-t-0 first:pt-0 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-8'>
      <div className='space-y-1.5'>
        <div className='flex items-center justify-between gap-2 lg:block'>
          <h2 className='text-[13px] font-semibold tracking-[-0.01em] text-foreground'>
            {title}
          </h2>
          {badge && <div className='lg:mt-2.5'>{badge}</div>}
        </div>
        <p className='text-xs leading-5 text-muted-foreground'>{description}</p>
      </div>
      <div className='vrc-surface min-w-0 rounded-lg border bg-card p-5'>
        {children}
      </div>
    </section>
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
  children: ReactNode;
}) {
  return (
    <div className='min-w-0 space-y-1.5'>
      <div>
        <label htmlFor={id} className='text-xs font-medium text-foreground'>
          {label}
        </label>
        <p className='mt-0.5 text-[11px] leading-4 text-muted-foreground'>
          {description}
        </p>
      </div>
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
  const [savedNotice, setSavedNotice] = useState(false);
  const preferences = state.preferences;

  useEffect(() => {
    if (!savedNotice) return;
    const timer = window.setTimeout(() => setSavedNotice(false), 2000);
    return () => window.clearTimeout(timer);
  }, [savedNotice]);

  const updatePreferences = (changes: Partial<Preferences>) => {
    dispatch({ type: 'preferences/update', changes });
    setResetMessage(null);
    if (storageStatus === 'saved') setSavedNotice(true);
  };

  const handleThemeChange = (nextTheme: Theme) => {
    setTheme(nextTheme);
    setResetMessage(null);
    if (!persistenceFailed) setSavedNotice(true);
  };

  const handleReset = () => {
    resetData();
    setTheme('system');
    setConfirmingReset(false);
    setSavedNotice(false);
    setResetMessage(
      'Demonstration data and workspace preferences were restored. Appearance returned to the system theme.',
    );
  };

  return (
    <div className='max-w-5xl space-y-6'>
      <PageHeader
        title='Settings'
        description='Appearance, saved directory defaults and local storage controls for this demonstration workspace.'
        actions={
          savedNotice ? (
            <span className='vrc-fade-in inline-flex items-center gap-1.5 rounded-[5px] border border-emerald-700/20 bg-emerald-600/[0.08] px-2.5 py-1 text-xs font-medium text-emerald-800 dark:border-emerald-400/25 dark:text-emerald-300'>
              <CheckIcon aria-hidden='true' className='size-3.5' />
              Saved
            </span>
          ) : undefined
        }
      />

      {(storageStatus === 'error' || persistenceFailed) && (
        <div
          role='alert'
          className='rounded-lg border border-amber-600/25 bg-amber-500/[0.08] px-4 py-3 text-xs leading-5 text-amber-950 dark:border-amber-400/25 dark:text-amber-100'
        >
          <p className='font-medium'>
            Changes could not be saved in this browser.
          </p>
          <p className='mt-1 text-amber-900/80 dark:text-amber-100/80'>
            {storageWarning ??
              'They remain available for this session, but will be lost when the page closes.'}
          </p>
        </div>
      )}

      <div className='space-y-6'>
        <SettingSection
          title='Appearance'
          description='Choose how the console looks. Theme selection persists in this browser and applies before first paint.'
        >
          <fieldset>
            <legend className='sr-only'>Color theme</legend>
            <div className='grid gap-2.5 sm:grid-cols-3'>
              {THEME_OPTIONS.map((option) => {
                const selected = theme === option.value;

                return (
                  <button
                    key={option.value}
                    type='button'
                    onClick={() => handleThemeChange(option.value)}
                    aria-pressed={selected}
                    className={cn(
                      'flex flex-col gap-3 rounded-md border p-3.5 text-left transition-[border-color,background-color,box-shadow] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                      selected
                        ? 'border-primary/50 bg-primary/[0.06] ring-1 ring-primary/20'
                        : 'border-border bg-background/60 hover:border-foreground/20 hover:bg-accent/50',
                    )}
                  >
                    <div className='flex w-full items-center justify-between gap-2'>
                      <span
                        aria-hidden='true'
                        className={cn(
                          'size-5 rounded-full border shadow-xs',
                          option.swatch,
                        )}
                      />
                      <option.Icon
                        aria-hidden='true'
                        className={cn(
                          'size-4',
                          selected ? 'text-primary' : 'text-muted-foreground',
                        )}
                      />
                    </div>
                    <span>
                      <span className='block text-xs font-medium text-foreground'>
                        {option.label}
                      </span>
                      <span className='mt-0.5 block text-[11px] text-muted-foreground'>
                        {option.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>
          <p className='mt-3.5 text-[11px] text-muted-foreground'>
            Available themes: {THEMES.join(', ')}. Motion follows your system
            reduced-motion setting.
          </p>
        </SettingSection>

        <SettingSection
          title='Workspace preferences'
          description='Changes save automatically in this browser and apply immediately across tables and overview charts.'
        >
          <div className='space-y-5'>
            <div className='grid gap-5 sm:grid-cols-2'>
              <fieldset className='min-w-0 sm:col-span-2'>
                <legend className='text-xs font-medium text-foreground'>
                  Table density
                </legend>
                <p className='mt-0.5 text-[11px] leading-4 text-muted-foreground'>
                  Adjust vertical padding in vendor and assessment tables.
                </p>
                <div className='mt-2.5 grid grid-cols-2 gap-2.5 sm:max-w-md'>
                  {DENSITY_OPTIONS.map((density) => (
                    <button
                      key={density}
                      type='button'
                      aria-pressed={preferences.density === density}
                      onClick={() => updatePreferences({ density })}
                      className={cn(
                        'rounded-md border px-3 py-2.5 text-left transition-[border-color,background-color] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        preferences.density === density
                          ? 'border-primary/50 bg-primary/[0.06] ring-1 ring-primary/20'
                          : 'border-border bg-background/60 hover:border-foreground/20 hover:bg-accent/50',
                      )}
                    >
                      <span className='block text-xs font-medium text-foreground'>
                        {DENSITY_LABELS[density].label}
                      </span>
                      <span className='mt-0.5 block text-[11px] text-muted-foreground'>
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
                <Select
                  id='setting-page-size'
                  value={preferences.pageSize}
                  onChange={(event) =>
                    updatePreferences({
                      pageSize: Number(event.target.value) as PageSize,
                    })
                  }
                >
                  {PAGE_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {size} rows
                    </option>
                  ))}
                </Select>
              </SettingField>

              <SettingField
                id='setting-capacity'
                label='Monitoring capacity'
                description='Vendors the overview expects to monitor (1–100).'
              >
                <CapacityField
                  value={preferences.monitoringCapacity}
                  onCommit={(capacity) =>
                    updatePreferences({ monitoringCapacity: capacity })
                  }
                />
              </SettingField>
            </div>

            <div className='border-t pt-5'>
              <h3 className='text-xs font-semibold text-foreground'>
                Saved directory defaults
              </h3>
              <p className='mt-0.5 text-[11px] leading-4 text-muted-foreground'>
                Applied when a directory URL does not specify its own filters.
                Clearing filters returns to these defaults.
              </p>
              <div className='mt-4 grid gap-4 sm:grid-cols-3'>
                <SettingField
                  id='setting-default-region'
                  label='Default vendor region'
                  description='Starting region filter.'
                >
                  <Select
                    id='setting-default-region'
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
                  </Select>
                </SettingField>
                <SettingField
                  id='setting-default-criticality'
                  label='Default vendor criticality'
                  description='Starting criticality filter.'
                >
                  <Select
                    id='setting-default-criticality'
                    value={preferences.defaultCriticality}
                    onChange={(event) =>
                      updatePreferences({
                        defaultCriticality: event.target.value as
                          | CriticalityTier
                          | 'all',
                      })
                    }
                  >
                    <option value='all'>All tiers</option>
                    {CRITICALITY_TIERS.map((tier) => (
                      <option key={tier} value={tier}>
                        {CRITICALITY_LABELS[tier]}
                      </option>
                    ))}
                  </Select>
                </SettingField>
                <SettingField
                  id='setting-default-assessment-status'
                  label='Default assessment outcome'
                  description='Starting outcome filter.'
                >
                  <Select
                    id='setting-default-assessment-status'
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
                  </Select>
                </SettingField>
              </div>
            </div>
          </div>
        </SettingSection>

        <SettingSection
          title='Data & storage'
          description='Vendors, assessments and preferences persist in this browser using versioned local storage.'
          badge={
            <span
              className={cn(
                'inline-flex w-fit items-center gap-1.5 rounded-[5px] border px-2 py-1 text-[11px] font-medium leading-none',
                storageStatus === 'saved'
                  ? 'border-emerald-700/20 bg-emerald-600/[0.08] text-emerald-800 dark:border-emerald-400/25 dark:text-emerald-300'
                  : 'border-amber-700/25 bg-amber-500/[0.1] text-amber-800 dark:border-amber-400/25 dark:text-amber-300',
              )}
            >
              <span
                aria-hidden='true'
                className='size-1.5 rounded-full bg-current'
              />
              {storageStatus === 'saved'
                ? 'Saved locally'
                : 'Storage unavailable'}
            </span>
          }
        >
          <div className='space-y-5'>
            <dl className='grid gap-px overflow-hidden rounded-md border bg-border text-xs sm:grid-cols-3'>
              <div className='bg-card p-3'>
                <dt className='text-[11px] text-muted-foreground'>Vendors</dt>
                <dd className='mt-0.5 text-base font-semibold tabular-nums text-foreground'>
                  {state.vendors.length}
                </dd>
              </div>
              <div className='bg-card p-3'>
                <dt className='text-[11px] text-muted-foreground'>
                  Assessments
                </dt>
                <dd className='mt-0.5 text-base font-semibold tabular-nums text-foreground'>
                  {state.assessments.length}
                </dd>
              </div>
              <div className='bg-card p-3'>
                <dt className='text-[11px] text-muted-foreground'>
                  Storage key
                </dt>
                <dd className='mt-1 truncate font-mono text-[11px] text-foreground'>
                  {DATA_STORAGE_KEY}
                </dd>
              </div>
            </dl>

            <div className='rounded-md border border-destructive/30 bg-destructive/[0.04] p-4'>
              <div className='flex items-start gap-3'>
                <RotateCcwIcon
                  aria-hidden='true'
                  className='mt-0.5 size-4 shrink-0 text-destructive'
                />
                <div className='min-w-0 flex-1'>
                  <p className='text-xs font-semibold text-foreground'>
                    Reset demonstration data
                  </p>
                  <p className='mt-1 text-xs leading-5 text-muted-foreground'>
                    Clears local vendor and assessment edits, restores the
                    original sample dataset and resets workspace preferences and
                    appearance to defaults.
                  </p>

                  {confirmingReset ? (
                    <div
                      role='group'
                      aria-label='Confirm demonstration data reset'
                      className='vrc-fade-in mt-3.5 flex flex-wrap gap-2'
                    >
                      <Button
                        type='button'
                        variant='destructive'
                        size='sm'
                        onClick={handleReset}
                      >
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
                      className='mt-3.5 border-destructive/35 bg-card text-rose-700 hover:border-destructive/50 hover:bg-destructive/[0.08] hover:text-rose-800 dark:bg-card dark:text-rose-300 dark:hover:text-rose-200'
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
              <p
                role='status'
                className='vrc-fade-in text-xs font-medium text-emerald-700 dark:text-emerald-300'
              >
                {resetMessage}
              </p>
            )}
          </div>
        </SettingSection>

        <SettingSection
          title='About this workspace'
          description='Runtime disclosure and version details.'
        >
          <div className='space-y-3 text-xs leading-5 text-muted-foreground'>
            <div className='flex items-start gap-2.5'>
              <DatabaseIcon
                aria-hidden='true'
                className='mt-0.5 size-4 shrink-0'
              />
              <p>
                Vendor Risk Console is a frontend-only demonstration. It has no
                authentication, backend service, telemetry or paid API
                integration.
              </p>
            </div>
            <div className='flex items-start gap-2.5'>
              <MonitorIcon
                aria-hidden='true'
                className='mt-0.5 size-4 shrink-0'
              />
              <p>
                Vendor ratings and assessment findings are simulated. Do not use
                this dataset to make real security or procurement decisions.
              </p>
            </div>
            <p className='border-t pt-3 font-mono text-[11px]'>
              Vendor Risk Console · v0.1.0
            </p>
          </div>
        </SettingSection>
      </div>
    </div>
  );
}
