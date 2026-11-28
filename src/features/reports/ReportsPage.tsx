import { useState } from 'react';
import { DownloadIcon, XIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DashboardCard } from '@/components/DashboardCard';
import { MetricStrip } from '@/components/MetricStrip';
import { PageHeader } from '@/components/Page';
import { RiskBadge } from '@/components/RiskBadge';
import { RiskBars } from '@/components/RiskBars';
import { Button } from '@/components/ui/button';
import {
  ASSESSMENT_STATUSES,
  ASSESSMENT_STATUS_LABELS,
  CRITICALITY_LABELS,
  CRITICALITY_TIERS,
  REGIONS,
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
import { useAppStore } from '@/store/app-context';
import { selectRiskCounts, type VendorWithRisk } from '@/store/selectors';
import type { Assessment } from '@/data/types';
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

const FIELD_CLASS =
  'mt-1.5 h-9 w-full rounded-md border border-input bg-background px-2.5 text-xs shadow-xs outline-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30';

function FilterField({
  label,
  htmlFor,
  children,
}: {
  label: string;
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <div className='min-w-0'>
      <label htmlFor={htmlFor} className='text-[11px] font-medium text-muted-foreground'>
        {label}
      </label>
      {children}
    </div>
  );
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
        state.vendors.find((vendor) => vendor.id === assessment.vendorId)?.name ??
        'Unknown vendor',
    }))
    .sort((a, b) => b.assessedAt.localeCompare(a.assessedAt) || b.id.localeCompare(a.id));
  const counts = selectRiskCounts(vendors);
  const highCritical = counts.high + counts.critical;
  const assessedVendorCount = new Set(assessments.map((item) => item.vendorId)).size;
  const followUps = assessments.filter((item) => item.status === 'follow-up').length;
  const average = averageRating(vendors);
  const activeFilters = countActiveReportFilters(filters);
  const monthlyActivity = selectMonthlyActivity(assessments);
  const maxMonthly = Math.max(1, ...monthlyActivity.map((month) => month.count));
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
  const criticalVendors = vendors
    .filter((vendor) => vendor.riskTier === 'high' || vendor.riskTier === 'critical')
    .slice(0, 6);

  const updateFilter = <Key extends keyof ReportFilters>(
    key: Key,
    value: ReportFilters[Key],
  ) => {
    setSearchParams((current) =>
      writeReportFilters(current, { [key]: value } as Partial<ReportFilters>),
    );
    setFeedback(null);
  };

  const resetFilters = () => {
    setSearchParams((current) => writeReportFilters(current, EMPTY_REPORT_FILTERS));
    setFeedback(null);
  };

  const exportVendors = () => {
    if (validationError) return;
    const columns: CsvColumn<VendorWithRisk>[] = [
      { header: 'Vendor', value: (row) => row.name },
      { header: 'Website', value: (row) => row.website },
      { header: 'Category', value: (row) => row.category },
      { header: 'Region', value: (row) => row.region },
      { header: 'Criticality', value: (row) => CRITICALITY_LABELS[row.criticality] },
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
    setFeedback(`Exported ${vendors.length} filtered vendor${vendors.length === 1 ? '' : 's'} to CSV.`);
  };

  const exportAssessments = () => {
    if (validationError) return;
    const columns: CsvColumn<ReportAssessment>[] = [
      { header: 'Vendor', value: (row) => row.vendorName },
      { header: 'Review date', value: (row) => row.assessedAt },
      { header: 'Assessor', value: (row) => row.assessor },
      { header: 'Status', value: (row) => ASSESSMENT_STATUS_LABELS[row.status] },
      { header: 'Simulated rating', value: (row) => row.rating },
      { header: 'Findings', value: (row) => row.findings },
      { header: 'Recorded', value: (row) => row.createdAt },
      { header: 'Vendor region', value: (row) =>
        state.vendors.find((vendor) => vendor.id === row.vendorId)?.region ?? '',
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
    <div className='space-y-6'>
      <PageHeader
        eyebrow='Reporting'
        title='Reports'
        description='Portfolio summaries and filtered CSV extracts calculated from the current local workspace. No external reporting service is connected.'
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
              variant='outline'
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

      <section className='rounded-xl border bg-card shadow-xs' aria-labelledby='report-filters-heading'>
        <div className='flex flex-col gap-2 border-b px-5 py-4 sm:flex-row sm:items-start sm:justify-between'>
          <div>
            <h2 id='report-filters-heading' className='text-sm font-semibold'>
              Report filters
            </h2>
            <p className='mt-1 text-xs text-muted-foreground'>
              Filters are saved in the URL and scope assessment activity and both CSV exports.
            </p>
          </div>
          <div className='flex items-center gap-3 text-[11px] text-muted-foreground'>
            <span>{activeFilters} active</span>
            <Button
              type='button'
              variant='ghost'
              size='sm'
              onClick={resetFilters}
              disabled={activeFilters === 0}
            >
              Clear filters
            </Button>
          </div>
        </div>
        <div className='grid gap-3 p-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6'>
          <FilterField label='Region' htmlFor='report-region'>
            <select
              id='report-region'
              className={FIELD_CLASS}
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
            </select>
          </FilterField>
          <FilterField label='Criticality' htmlFor='report-criticality'>
            <select
              id='report-criticality'
              className={FIELD_CLASS}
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
            </select>
          </FilterField>
          <FilterField label='Risk tier' htmlFor='report-risk'>
            <select
              id='report-risk'
              className={FIELD_CLASS}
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
            </select>
          </FilterField>
          <FilterField label='Assessment outcome' htmlFor='report-assessment-status'>
            <select
              id='report-assessment-status'
              className={FIELD_CLASS}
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
            </select>
          </FilterField>
          <FilterField label='Period from' htmlFor='report-from'>
            <input
              id='report-from'
              type='date'
              className={FIELD_CLASS}
              value={filters.from}
              max={filters.to || undefined}
              onChange={(event) => updateFilter('from', event.target.value)}
            />
          </FilterField>
          <FilterField label='Period to' htmlFor='report-to'>
            <input
              id='report-to'
              type='date'
              className={FIELD_CLASS}
              value={filters.to}
              min={filters.from || undefined}
              onChange={(event) => updateFilter('to', event.target.value)}
            />
          </FilterField>
        </div>
        {validationError && (
          <p role='alert' className='border-t px-5 py-3 text-xs text-destructive'>
            {validationError}
          </p>
        )}
        <div className='flex flex-wrap items-center justify-between gap-2 border-t px-5 py-3 text-[11px] text-muted-foreground'>
          <p>
            {vendors.length} vendor{vendors.length === 1 ? '' : 's'} and{' '}
            {assessments.length} assessment{assessments.length === 1 ? '' : 's'} in scope
            {filters.from || filters.to
              ? ` · ${filters.from || 'start'} to ${filters.to || 'today'}`
              : ''}
          </p>
          <p>Ratings are simulated.</p>
        </div>
      </section>

      {feedback && (
        <div
          role='status'
          className='flex items-center justify-between gap-3 rounded-lg border border-emerald-600/25 bg-emerald-500/[0.07] px-4 py-2.5 text-xs text-emerald-900 dark:border-emerald-400/25 dark:text-emerald-100'
        >
          <p>{feedback}</p>
          <button
            type='button'
            onClick={() => setFeedback(null)}
            className='rounded-sm p-0.5 hover:bg-emerald-500/10 focus-visible:ring-2 focus-visible:ring-emerald-600/40'
            aria-label='Dismiss export feedback'
          >
            <XIcon className='size-3.5' />
          </button>
        </div>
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
          },
          {
            label: 'Avg. simulated rating',
            value: average.toFixed(1),
            detail: 'across filtered vendors',
          },
        ]}
      />

      <div className='grid gap-6 lg:grid-cols-2'>
        <DashboardCard
          title='Risk distribution'
          description='Calculated risk tiers across the filtered vendor portfolio.'
        >
          <RiskBars counts={counts} total={vendors.length} />
          <div className='mt-5 grid grid-cols-2 gap-3 border-t pt-4 text-xs'>
            <div>
              <p className='text-muted-foreground'>Vendors assessed</p>
              <p className='mt-1 text-lg font-semibold tabular-nums'>{assessedVendorCount}</p>
            </div>
            <div>
              <p className='text-muted-foreground'>Assessment records</p>
              <p className='mt-1 text-lg font-semibold tabular-nums'>{assessments.length}</p>
            </div>
          </div>
        </DashboardCard>

        <DashboardCard
          title='Assessment activity'
          description='Outcomes and recent review volume for the current scope.'
        >
          <div className='grid grid-cols-3 gap-px overflow-hidden rounded-lg border bg-border'>
            {statusCounts.map(({ status, count }) => (
              <div key={status} className='bg-card px-3 py-3'>
                <p className='text-[10px] uppercase tracking-wide text-muted-foreground'>
                  {ASSESSMENT_STATUS_LABELS[status]}
                </p>
                <p className='mt-1 text-lg font-semibold tabular-nums'>{count}</p>
              </div>
            ))}
          </div>
          {monthlyActivity.length === 0 ? (
            <p className='mt-5 rounded-lg border border-dashed px-4 py-6 text-center text-xs text-muted-foreground'>
              No assessments match this scope. Adjust the filters or period.
            </p>
          ) : (
            <div className='mt-5 space-y-3'>
              <p className='text-[10px] font-medium uppercase tracking-[0.08em] text-muted-foreground'>
                Recent months
              </p>
              {monthlyActivity.map((month) => (
                <div
                  key={month.key}
                  className='grid grid-cols-[76px_minmax(0,1fr)_24px] items-center gap-2.5 text-xs'
                >
                  <span className='text-muted-foreground'>{month.label}</span>
                  <div className='h-1.5 overflow-hidden rounded-full bg-muted'>
                    <div
                      className='h-full rounded-full bg-primary/70'
                      style={{ width: `${Math.round((month.count / maxMonthly) * 100)}%` }}
                    />
                  </div>
                  <span className='text-right font-medium tabular-nums'>{month.count}</span>
                </div>
              ))}
            </div>
          )}
        </DashboardCard>
      </div>

      <DashboardCard
        title='Regional exposure'
        description='Filtered vendors grouped by operating region.'
        contentClassName='p-0'
      >
        <ul className='divide-y sm:hidden'>
          {regionalRows.map((row) => (
            <li key={row.region} className='px-5 py-3.5'>
              <div className='flex items-baseline justify-between gap-3'>
                <p className='text-xs font-medium'>{row.region}</p>
                <p className='text-[11px] text-muted-foreground'>
                  {row.total} vendor{row.total === 1 ? '' : 's'}
                </p>
              </div>
              <dl className='mt-2 grid grid-cols-2 gap-2 text-[11px]'>
                <div className='flex items-baseline justify-between gap-2 rounded-md bg-muted/40 px-2.5 py-1.5'>
                  <dt className='text-muted-foreground'>High or critical</dt>
                  <dd className='font-medium tabular-nums'>{row.elevated}</dd>
                </div>
                <div className='flex items-baseline justify-between gap-2 rounded-md bg-muted/40 px-2.5 py-1.5'>
                  <dt className='text-muted-foreground'>Sensitive data</dt>
                  <dd className='font-medium tabular-nums'>{row.sensitive}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
        <div className='hidden overflow-x-auto sm:block'>
          <table className='w-full text-left text-xs'>
            <caption className='sr-only'>Regional exposure by operating region</caption>
            <thead className='bg-muted/40 text-[10px] uppercase tracking-wide text-muted-foreground'>
              <tr>
                <th className='px-5 py-2.5 font-medium'>Region</th>
                <th className='px-5 py-2.5 text-right font-medium'>Vendors</th>
                <th className='px-5 py-2.5 text-right font-medium'>High or critical</th>
                <th className='px-5 py-2.5 text-right font-medium'>Sensitive data</th>
              </tr>
            </thead>
            <tbody className='divide-y'>
              {regionalRows.map((row) => (
                <tr key={row.region}>
                  <th scope='row' className='px-5 py-3 font-medium'>{row.region}</th>
                  <td className='px-5 py-3 text-right tabular-nums'>{row.total}</td>
                  <td className='px-5 py-3 text-right tabular-nums'>{row.elevated}</td>
                  <td className='px-5 py-3 text-right tabular-nums'>{row.sensitive}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DashboardCard>

      <DashboardCard
        title='Critical vendors'
        description='Highest calculated risk in the filtered portfolio.'
        footer={
          <Link to='/vendors' className='text-xs font-medium text-primary hover:underline'>
            Open vendor directory
          </Link>
        }
      >
        {criticalVendors.length === 0 ? (
          <p className='rounded-lg border border-dashed px-4 py-8 text-center text-xs text-muted-foreground'>
            No high or critical risk vendors match these filters.
          </p>
        ) : (
          <ul className='divide-y'>
            {criticalVendors.map((vendor) => (
              <li
                key={vendor.id}
                className='flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between'
              >
                <div className='min-w-0'>
                  <Link
                    to={`/vendors/${vendor.id}`}
                    className='text-xs font-medium hover:text-primary hover:underline'
                  >
                    {vendor.name}
                  </Link>
                  <p className='mt-0.5 truncate text-[11px] text-muted-foreground'>
                    {vendor.region} · {CRITICALITY_LABELS[vendor.criticality]} · {vendor.category}
                  </p>
                </div>
                <div className='flex shrink-0 items-center gap-3'>
                  <span className='text-[11px] text-muted-foreground'>
                    Rated {vendor.rating} · {formatDate(vendor.updatedAt)}
                  </span>
                  <RiskBadge tier={vendor.riskTier} score={vendor.riskScore} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </DashboardCard>
    </div>
  );
}
