import { useState, type ReactNode } from 'react';
import {
  AlertCircleIcon,
  ArrowRightIcon,
  ChevronRightIcon,
  DownloadIcon,
  XIcon,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ActiveFilterChips, type FilterChip } from '@/components/ActiveFilterChips';
import { DashboardCard } from '@/components/DashboardCard';
import { FeedbackBanner } from '@/components/FeedbackBanner';
import { MetricStrip } from '@/components/MetricStrip';
import { PageHeader } from '@/components/Page';
import { RiskBadge } from '@/components/RiskBadge';
import { RiskBars } from '@/components/RiskBars';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import {
  ASSESSMENT_STATUSES,
  ASSESSMENT_STATUS_LABELS,
  CRITICALITY_LABELS,
  CRITICALITY_TIERS,
  REGIONS,
  type Assessment,
  type AssessmentStatus,
  type CriticalityTier,
  type Region,
} from '@/data/types';
import { downloadCsv, serializeCsv, type CsvColumn } from '@/lib/csv';
import { localIsoDate } from '@/lib/dates';
import { formatDate } from '@/lib/format';
import {
  RISK_TIERS,
  RISK_TIER_LABELS,
  averageRating,
  type RiskTier,
} from '@/lib/risk';
import { useStableSearchParams } from '@/lib/use-stable-search-params';
import { cn } from '@/lib/utils';
import { useAppStore } from '@/store/app-context';
import { selectRiskCounts, type VendorWithRisk } from '@/store/selectors';
import {
  EMPTY_REPORT_FILTERS,
  countActiveReportFilters,
  filterReportAssessments,
  filterReportVendors,
  readReportFilters,
  selectMonthlyActivity,
  validateReportFilters,
  writeReportFilters,
  type ReportFilters,
} from './report-filters';

type ReportAssessment = Assessment & { vendorName: string };

function FilterField({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: ReactNode;
}) {
  return (
    <div className='min-w-0 space-y-1.5'>
      <label
        htmlFor={htmlFor}
        className='block text-[11px] font-medium text-muted-foreground'
      >
        {label}
      </label>
      {children}
    </div>
  );
}

function isoDaysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return localIsoDate(date);
}

export default function ReportsPage() {
  const { state } = useAppStore();
  const [searchParams, setSearchParams] = useStableSearchParams();
  const filters = readReportFilters(searchParams);
  const [feedback, setFeedback] = useState<string | null>(null);
  const validationError = validateReportFilters(filters);
  const vendors = validationError
    ? []
    : filterReportVendors(state.vendors, filters);
  const vendorIds = new Set(vendors.map((vendor) => vendor.id));
  const assessments = validationError
    ? []
    : filterReportAssessments(state.assessments, vendorIds, filters);
  const assessmentRows: ReportAssessment[] = assessments
    .map((assessment) => ({
      ...assessment,
      vendorName:
        state.vendors.find((vendor) => vendor.id === assessment.vendorId)
          ?.name ?? 'Unknown vendor',
    }))
    .sort(
      (a, b) =>
        b.assessedAt.localeCompare(a.assessedAt) || b.id.localeCompare(a.id),
    );
  const counts = selectRiskCounts(vendors);
  const highCritical = counts.high + counts.critical;
  const assessedVendorCount = new Set(assessments.map((item) => item.vendorId))
    .size;
  const followUps = assessments.filter(
    (item) => item.status === 'follow-up',
  ).length;
  const average = averageRating(vendors);
  const activeFilters = countActiveReportFilters(filters);
  const monthlyActivity = [...selectMonthlyActivity(assessments)].reverse();
  const maxMonthly = Math.max(
    1,
    ...monthlyActivity.map((month) => month.count),
  );
  const statusCounts = ASSESSMENT_STATUSES.map((status) => ({
    status,
    count: assessments.filter((item) => item.status === status).length,
  }));
  const regionalRows = REGIONS.map((region) => {
    const regionalVendors = vendors.filter((vendor) => vendor.region === region);
    return {
      region,
      total: regionalVendors.length,
      elevated: regionalVendors.filter(
        (vendor) => vendor.riskTier === 'high' || vendor.riskTier === 'critical',
      ).length,
      sensitive: regionalVendors.filter(
        (vendor) => vendor.dataAccess === 'sensitive',
      ).length,
    };
  });
  const maxRegional = Math.max(1, ...regionalRows.map((row) => row.total));
  const criticalVendors = vendors
    .filter(
      (vendor) => vendor.riskTier === 'high' || vendor.riskTier === 'critical',
    )
    .slice(0, 6);

  const patchFilters = (patch: Partial<ReportFilters>) => {
    setSearchParams((current) => writeReportFilters(current, patch));
    setFeedback(null);
  };

  const updateFilter = <Key extends keyof ReportFilters>(
    key: Key,
    value: ReportFilters[Key],
  ) => {
    patchFilters({ [key]: value } as Partial<ReportFilters>);
  };

  const resetFilters = () => {
    patchFilters(EMPTY_REPORT_FILTERS);
  };

  const today = localIsoDate();
  const ninetyDaysAgo = isoDaysAgo(90);
  const ytdStart = `${today.slice(0, 4)}-01-01`;

  const filterChips: FilterChip[] = [];
  if (filters.region !== 'all') {
    filterChips.push({
      id: 'region',
      label: 'Region',
      value: filters.region,
      onRemove: () => updateFilter('region', 'all'),
    });
  }
  if (filters.criticality !== 'all') {
    filterChips.push({
      id: 'criticality',
      label: 'Criticality',
      value: CRITICALITY_LABELS[filters.criticality],
      onRemove: () => updateFilter('criticality', 'all'),
    });
  }
  if (filters.risk !== 'all') {
    filterChips.push({
      id: 'risk',
      label: 'Risk',
      value: RISK_TIER_LABELS[filters.risk],
      onRemove: () => updateFilter('risk', 'all'),
    });
  }
  if (filters.assessmentStatus !== 'all') {
    filterChips.push({
      id: 'outcome',
      label: 'Outcome',
      value: ASSESSMENT_STATUS_LABELS[filters.assessmentStatus],
      onRemove: () => updateFilter('assessmentStatus', 'all'),
    });
  }
  if (filters.from || filters.to) {
    filterChips.push({
      id: 'period',
      label: 'Period',
      value: `${filters.from || 'Start'} – ${filters.to || 'Today'}`,
      onRemove: () => patchFilters({ from: '', to: '' }),
    });
  }

  const exportVendors = () => {
    if (validationError) return;
    const columns: CsvColumn<VendorWithRisk>[] = [
      { header: 'Vendor', value: (row) => row.name },
      { header: 'Website', value: (row) => row.website },
      { header: 'Category', value: (row) => row.category },
      { header: 'Region', value: (row) => row.region },
      {
        header: 'Criticality',
        value: (row) => CRITICALITY_LABELS[row.criticality],
      },
      { header: 'Data access', value: (row) => row.dataAccess },
      { header: 'Status', value: (row) => row.status },
      { header: 'Simulated rating', value: (row) => row.rating },
      { header: 'Risk score', value: (row) => row.riskScore },
      { header: 'Risk tier', value: (row) => RISK_TIER_LABELS[row.riskTier] },
      { header: 'Contact name', value: (row) => row.contactName },
      { header: 'Contact email', value: (row) => row.contactEmail },
      { header: 'Last updated', value: (row) => row.updatedAt },
    ];
    downloadCsv(
      `vendors-${localIsoDate()}.csv`,
      serializeCsv(vendors, columns),
    );
    setFeedback(
      `Exported ${vendors.length} filtered vendor${vendors.length === 1 ? '' : 's'} to CSV.`,
    );
  };

  const exportAssessments = () => {
    if (validationError) return;
    const columns: CsvColumn<ReportAssessment>[] = [
      { header: 'Vendor', value: (row) => row.vendorName },
      { header: 'Review date', value: (row) => row.assessedAt },
      { header: 'Assessor', value: (row) => row.assessor },
      {
        header: 'Status',
        value: (row) => ASSESSMENT_STATUS_LABELS[row.status],
      },
      { header: 'Simulated rating', value: (row) => row.rating },
      { header: 'Findings', value: (row) => row.findings },
      { header: 'Recorded', value: (row) => row.createdAt },
      {
        header: 'Vendor region',
        value: (row) =>
          state.vendors.find((vendor) => vendor.id === row.vendorId)?.region ??
          '',
      },
    ];
    downloadCsv(
      `assessments-${localIsoDate()}.csv`,
      serializeCsv(assessmentRows, columns),
    );
    setFeedback(
      `Exported ${assessmentRows.length} filtered assessment${assessmentRows.length === 1 ? '' : 's'} to CSV.`,
    );
  };

  return (
    <div className='space-y-5'>
      <PageHeader
        title='Reports'
        description='Portfolio summaries and formula-safe CSV extracts calculated from the current local workspace.'
        actions={
          <>
            <Button
              type='button'
              variant='outline'
              size='sm'
              onClick={exportVendors}
              disabled={Boolean(validationError)}
            >
              <DownloadIcon className='size-3.5' />
              Export vendor CSV
            </Button>
            <Button
              type='button'
              variant='default'
              size='sm'
              onClick={exportAssessments}
              disabled={Boolean(validationError)}
            >
              <DownloadIcon className='size-3.5' />
              Export assessment CSV
            </Button>
          </>
        }
      />

      <section
        className='vrc-surface overflow-hidden rounded-lg border bg-card'
        aria-labelledby='report-filters-heading'
      >
        <div className='flex flex-col gap-2.5 border-b px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between'>
          <div>
            <h2
              id='report-filters-heading'
              className='text-[13px] font-semibold tracking-[-0.01em]'
            >
              Report filters
            </h2>
            <p className='mt-0.5 text-xs text-muted-foreground'>
              URL-backed filters scope charts, tables and both CSV exports.
            </p>
          </div>
          <div className='flex flex-wrap items-center gap-2'>
            <div
              role='group'
              aria-label='Date range presets'
              className='inline-flex items-center rounded-md border bg-muted/35 p-0.5 text-[11px]'
            >
              {[
                {
                  label: '90d',
                  active:
                    filters.from === ninetyDaysAgo && filters.to === today,
                  apply: () =>
                    patchFilters({ from: ninetyDaysAgo, to: today }),
                },
                {
                  label: 'YTD',
                  active: filters.from === ytdStart && filters.to === today,
                  apply: () => patchFilters({ from: ytdStart, to: today }),
                },
                {
                  label: 'All dates',
                  active: !filters.from && !filters.to,
                  apply: () => patchFilters({ from: '', to: '' }),
                },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type='button'
                  onClick={preset.apply}
                  className={cn(
                    'rounded-[4px] px-2 py-1 font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    preset.active
                      ? 'bg-card text-foreground shadow-xs'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            <span className='text-[11px] tabular-nums text-muted-foreground'>
              {activeFilters} active
            </span>
            <Button
              type='button'
              variant='ghost'
              size='sm'
              onClick={resetFilters}
              disabled={activeFilters === 0}
            >
              <XIcon />
              Clear filters
            </Button>
          </div>
        </div>
        <div className='grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6'>
          <FilterField label='Region' htmlFor='report-region'>
            <Select
              id='report-region'
              value={filters.region}
              onChange={(event) =>
                updateFilter('region', event.target.value as Region | 'all')
              }
            >
              <option value='all'>All regions</option>
              {REGIONS.map((region) => (
                <option key={region} value={region}>
                  {region}
                </option>
              ))}
            </Select>
          </FilterField>
          <FilterField label='Criticality' htmlFor='report-criticality'>
            <Select
              id='report-criticality'
              value={filters.criticality}
              onChange={(event) =>
                updateFilter(
                  'criticality',
                  event.target.value as CriticalityTier | 'all',
                )
              }
            >
              <option value='all'>All tiers</option>
              {CRITICALITY_TIERS.map((tier) => (
                <option key={tier} value={tier}>
                  {CRITICALITY_LABELS[tier]}
                </option>
              ))}
            </Select>
          </FilterField>
          <FilterField label='Risk tier' htmlFor='report-risk'>
            <Select
              id='report-risk'
              value={filters.risk}
              onChange={(event) =>
                updateFilter('risk', event.target.value as RiskTier | 'all')
              }
            >
              <option value='all'>All risk tiers</option>
              {RISK_TIERS.map((tier) => (
                <option key={tier} value={tier}>
                  {RISK_TIER_LABELS[tier]}
                </option>
              ))}
            </Select>
          </FilterField>
          <FilterField
            label='Assessment outcome'
            htmlFor='report-assessment-status'
          >
            <Select
              id='report-assessment-status'
              value={filters.assessmentStatus}
              onChange={(event) =>
                updateFilter(
                  'assessmentStatus',
                  event.target.value as AssessmentStatus | 'all',
                )
              }
            >
              <option value='all'>All outcomes</option>
              {ASSESSMENT_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {ASSESSMENT_STATUS_LABELS[status]}
                </option>
              ))}
            </Select>
          </FilterField>
          <FilterField label='Period from' htmlFor='report-from'>
            <Input
              id='report-from'
              type='date'
              value={filters.from}
              max={filters.to || undefined}
              onChange={(event) => updateFilter('from', event.target.value)}
            />
          </FilterField>
          <FilterField label='Period to' htmlFor='report-to'>
            <Input
              id='report-to'
              type='date'
              value={filters.to}
              min={filters.from || undefined}
              onChange={(event) => updateFilter('to', event.target.value)}
            />
          </FilterField>
        </div>
        {validationError && (
          <div
            role='alert'
            className='flex items-center gap-2 border-t bg-destructive/[0.06] px-5 py-2.5 text-xs font-medium text-destructive'
          >
            <AlertCircleIcon aria-hidden='true' className='size-3.5 shrink-0' />
            <span>{validationError}</span>
          </div>
        )}
        <div className='flex flex-wrap items-center justify-between gap-2.5 border-t bg-muted/20 px-5 py-2.5 text-[11px] text-muted-foreground'>
          <div className='flex flex-wrap items-center gap-2.5'>
            <p className='tabular-nums'>
              {vendors.length} vendor{vendors.length === 1 ? '' : 's'} and{' '}
              {assessments.length} assessment
              {assessments.length === 1 ? '' : 's'} in scope
              {filters.from || filters.to
                ? ` · ${filters.from || 'start'} to ${filters.to || 'today'}`
                : ''}
            </p>
            <ActiveFilterChips chips={filterChips} />
          </div>
          <p>Ratings are simulated.</p>
        </div>
      </section>

      {feedback && (
        <FeedbackBanner
          message={feedback}
          dismissLabel='Dismiss export feedback'
          onDismiss={() => setFeedback(null)}
        />
      )}

      <MetricStrip
        metrics={[
          {
            label: 'Vendors in scope',
            value: String(vendors.length),
            detail: `${state.vendors.length} in the current workspace`,
          },
          {
            label: 'High or critical',
            value: String(highCritical),
            detail: 'filtered vendors above medium risk',
            tone: highCritical > 0 ? 'danger' : 'default',
          },
          {
            label: 'Assessment records',
            value: String(assessments.length),
            detail: `${assessedVendorCount} vendor${assessedVendorCount === 1 ? '' : 's'} assessed in scope`,
          },
          {
            label: 'Follow-ups open',
            value: String(followUps),
            detail: 'filtered reviews requiring action',
            tone: followUps > 0 ? 'warning' : 'default',
          },
          {
            label: 'Avg. simulated rating',
            value: average.toFixed(1),
            detail: 'across filtered vendors',
          },
        ]}
      />

      <div className='grid gap-5 lg:grid-cols-2'>
        <DashboardCard
          title='Risk distribution'
          description='Calculated risk tiers across the filtered vendor portfolio.'
        >
          <RiskBars counts={counts} total={vendors.length} />
          <div className='mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-md border bg-border text-xs'>
            <div className='bg-card px-3.5 py-2.5'>
              <p className='text-[11px] text-muted-foreground'>
                Vendors assessed
              </p>
              <p className='mt-0.5 text-lg font-semibold tabular-nums text-foreground'>
                {assessedVendorCount}
              </p>
            </div>
            <div className='bg-card px-3.5 py-2.5'>
              <p className='text-[11px] text-muted-foreground'>
                Assessment records
              </p>
              <p className='mt-0.5 text-lg font-semibold tabular-nums text-foreground'>
                {assessments.length}
              </p>
            </div>
          </div>
        </DashboardCard>

        <DashboardCard
          title='Assessment activity'
          description='Outcomes and monthly review volume for the active scope.'
        >
          <div className='grid grid-cols-3 gap-px overflow-hidden rounded-md border bg-border'>
            {statusCounts.map(({ status, count }) => (
              <div key={status} className='bg-card px-3 py-2.5'>
                <p className='text-[11px] leading-4 text-muted-foreground'>
                  {ASSESSMENT_STATUS_LABELS[status]}
                </p>
                <p className='mt-0.5 text-lg font-semibold tabular-nums text-foreground'>
                  {count}
                </p>
              </div>
            ))}
          </div>
          {monthlyActivity.length === 0 ? (
            <div className='mt-5 rounded-md border border-dashed bg-muted/15 px-4 py-8 text-center'>
              <p className='text-xs font-medium text-foreground'>
                No assessments match this scope
              </p>
              <p className='mt-1 text-[11px] text-muted-foreground'>
                Adjust the filters or clear the selected period to view review
                volume.
              </p>
            </div>
          ) : (
            <figure
              aria-label='Monthly assessment volume'
              className='mt-5'
            >
              <p className='mb-3 text-[11px] font-medium text-muted-foreground'>
                Recent monthly reviews
              </p>
              <div className='relative'>
                <div
                  aria-hidden='true'
                  className='pointer-events-none absolute inset-x-0 top-5 bottom-6 flex flex-col justify-between'
                >
                  <div className='border-t border-dashed border-border/80' />
                  <div className='border-t border-dashed border-border/60' />
                  <div className='border-t border-border' />
                </div>
                <div
                  className='relative grid items-end gap-2 pt-5'
                  style={{
                    gridTemplateColumns: `repeat(${monthlyActivity.length}, minmax(0, 1fr))`,
                  }}
                >
                  {monthlyActivity.map((month) => {
                    const pct = Math.max(
                      12,
                      Math.round((month.count / maxMonthly) * 100),
                    );

                    return (
                      <div
                        key={month.key}
                        className='group flex flex-col items-center gap-1.5'
                      >
                        <div className='flex h-[108px] w-full flex-col items-center justify-end'>
                          <span className='mb-1 text-[11px] font-semibold tabular-nums text-foreground'>
                            {month.count}
                          </span>
                          <div
                            title={`${month.label}: ${month.count} review${month.count === 1 ? '' : 's'}`}
                            className='w-full max-w-[36px] rounded-t-[4px] bg-primary/75 transition-[height,background-color] duration-200 group-hover:bg-primary'
                            style={{ height: `${pct}%` }}
                          />
                        </div>
                        <span className='truncate text-[10px] tabular-nums text-muted-foreground'>
                          {month.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
              <figcaption className='sr-only'>
                Monthly reviews:{' '}
                {monthlyActivity
                  .map((month) => `${month.label}: ${month.count}`)
                  .join(', ')}
                .
              </figcaption>
            </figure>
          )}
        </DashboardCard>
      </div>

      <DashboardCard
        title='Regional exposure'
        description='Filtered vendors grouped by operating region and sensitivity.'
        contentClassName='p-0'
      >
        <ul className='divide-y sm:hidden'>
          {regionalRows.map((row) => (
            <li key={row.region} className='px-5 py-3.5'>
              <div className='flex items-baseline justify-between gap-3'>
                <p className='text-xs font-medium text-foreground'>
                  {row.region}
                </p>
                <p className='text-[11px] tabular-nums text-muted-foreground'>
                  {row.total} vendor{row.total === 1 ? '' : 's'}
                </p>
              </div>
              <dl className='mt-2 grid grid-cols-2 gap-2 text-[11px]'>
                <div className='flex items-baseline justify-between gap-2 rounded-md bg-muted/40 px-2.5 py-1.5'>
                  <dt className='text-muted-foreground'>High or critical</dt>
                  <dd
                    className={cn(
                      'font-semibold tabular-nums',
                      row.elevated > 0 &&
                        'text-orange-800 dark:text-orange-300',
                    )}
                  >
                    {row.elevated}
                  </dd>
                </div>
                <div className='flex items-baseline justify-between gap-2 rounded-md bg-muted/40 px-2.5 py-1.5'>
                  <dt className='text-muted-foreground'>Sensitive data</dt>
                  <dd className='font-semibold tabular-nums text-foreground'>
                    {row.sensitive}
                  </dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
        <div className='hidden overflow-x-auto sm:block'>
          <table className='w-full text-left text-xs'>
            <caption className='sr-only'>
              Regional exposure by operating region
            </caption>
            <thead className='border-b bg-muted/35 text-xs text-muted-foreground'>
              <tr>
                <th className='px-5 py-2.5 font-medium'>Region</th>
                <th className='px-5 py-2.5 text-right font-medium'>Vendors</th>
                <th className='px-5 py-2.5 text-right font-medium'>
                  High or critical
                </th>
                <th className='px-5 py-2.5 text-right font-medium'>
                  Sensitive data
                </th>
              </tr>
            </thead>
            <tbody className='divide-y'>
              {regionalRows.map((row) => (
                <tr
                  key={row.region}
                  className='transition-colors duration-150 hover:bg-muted/35'
                >
                  <th
                    scope='row'
                    className='px-5 py-3 font-medium text-foreground'
                  >
                    <div className='flex items-center gap-3'>
                      <span>{row.region}</span>
                      <span
                        aria-hidden='true'
                        className='hidden h-1.5 w-20 overflow-hidden rounded-full bg-muted md:inline-block'
                      >
                        <span
                          className='block h-full rounded-full bg-primary/60'
                          style={{
                            width: `${Math.round((row.total / maxRegional) * 100)}%`,
                          }}
                        />
                      </span>
                    </div>
                  </th>
                  <td className='px-5 py-3 text-right font-medium tabular-nums text-foreground'>
                    {row.total}
                  </td>
                  <td
                    className={cn(
                      'px-5 py-3 text-right font-medium tabular-nums',
                      row.elevated > 0
                        ? 'text-orange-800 dark:text-orange-300'
                        : 'text-muted-foreground',
                    )}
                  >
                    {row.elevated}
                  </td>
                  <td className='px-5 py-3 text-right tabular-nums text-foreground'>
                    {row.sensitive}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DashboardCard>

      <DashboardCard
        title='Critical vendors'
        description='Highest calculated risk in the filtered portfolio.'
        contentClassName='p-0'
        footer={
          <Link
            to='/vendors'
            className='inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline'
          >
            <span>Open vendor directory</span>
            <ArrowRightIcon aria-hidden='true' className='size-3' />
          </Link>
        }
      >
        {criticalVendors.length === 0 ? (
          <div className='px-5 py-8 text-center'>
            <p className='text-xs font-medium text-foreground'>
              No high or critical risk vendors match these filters.
            </p>
            <p className='mt-1 text-[11px] text-muted-foreground'>
              Try broadening your risk tier or region filters to inspect
              elevated vendors.
            </p>
          </div>
        ) : (
          <ul className='divide-y'>
            {criticalVendors.map((vendor) => (
              <li
                key={vendor.id}
                className='flex flex-col gap-2 px-5 py-3 transition-colors duration-150 hover:bg-muted/35 sm:flex-row sm:items-center sm:justify-between'
              >
                <div className='min-w-0'>
                  <Link
                    to={`/vendors/${vendor.id}`}
                    className='text-[13px] font-medium text-foreground underline-offset-4 hover:text-primary hover:underline focus-visible:rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                  >
                    {vendor.name}
                  </Link>
                  <p className='mt-0.5 truncate text-[11px] text-muted-foreground'>
                    {vendor.region} · {CRITICALITY_LABELS[vendor.criticality]} ·{' '}
                    {vendor.category}
                  </p>
                </div>
                <div className='flex shrink-0 items-center gap-3'>
                  <span className='text-[11px] tabular-nums text-muted-foreground'>
                    Rated {vendor.rating} · {formatDate(vendor.updatedAt)}
                  </span>
                  <RiskBadge tier={vendor.riskTier} score={vendor.riskScore} />
                  <ChevronRightIcon
                    aria-hidden='true'
                    className='hidden size-3.5 text-muted-foreground/50 sm:block'
                  />
                </div>
              </li>
            ))}
          </ul>
        )}
      </DashboardCard>
    </div>
  );
}
