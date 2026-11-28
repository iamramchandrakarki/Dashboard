import { Link } from 'react-router-dom';
import { FileTextIcon, TriangleAlertIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { CapacityRadial } from '@/components/AppRadialChart';
import { RegionalRiskChart } from '@/components/AppBarChart';
import { DashboardCard } from '@/components/DashboardCard';
import { PageHeader } from '@/components/Page';
import { MetricStrip } from '@/components/MetricStrip';
import { RiskBadge } from '@/components/RiskBadge';
import { AssessmentStatusBadge } from '@/components/StatusBadge';
import { usePrefersReducedMotion } from '@/hooks/use-prefers-reduced-motion';
import { averageRating } from '@/lib/risk';
import { formatDate } from '@/lib/format';
import { useAppStore } from '@/store/app-context';
import {
  selectAssessmentQueue,
  selectCapacityUsage,
  selectMonitoredVendors,
  selectOverdueAssessments,
  selectRegionalRisk,
  selectRiskCounts,
  selectVendorsByRisk,
} from '@/store/selectors';

export default function OverviewPage() {
  const { state } = useAppStore();
  const reduceMotion = usePrefersReducedMotion();
  const monitored = selectMonitoredVendors(state.vendors);
  const riskCounts = selectRiskCounts(state.vendors);
  const highCritical = riskCounts.high + riskCounts.critical;
  const average = averageRating(state.vendors);
  const capacity = state.preferences.monitoringCapacity;
  const usage = selectCapacityUsage(state.vendors, capacity);
  const overdue = selectOverdueAssessments(state.assessments);
  const regionalRisk = selectRegionalRisk(state.vendors);
  const priorityVendors = selectVendorsByRisk(state.vendors)
    .filter((vendor) => vendor.status !== 'inactive')
    .slice(0, 5);
  const assessmentQueue = selectAssessmentQueue(state, new Date(), 5);
  const followUpCount = state.assessments.filter(
    (assessment) => assessment.status === 'follow-up',
  ).length;
  const actionableCount = overdue.length + followUpCount;
  const emptyPortfolio = state.vendors.length === 0;
  const animate = !reduceMotion;

  return (
    <div className='space-y-6'>
      <PageHeader
        eyebrow='Workspace'
        title='Security overview'
        description='A consolidated view of the vendor portfolio, simulated risk exposure and monitoring capacity.'
        actions={
          <Button
            asChild
            variant='outline'
            size='sm'
          >
            <Link to='/reports'>
              <FileTextIcon />
              <span>View reports</span>
            </Link>
          </Button>
        }
      />

      {emptyPortfolio && (
        <div
          role='status'
          className='flex gap-3 rounded-xl border border-dashed bg-muted/20 p-5'
        >
          <TriangleAlertIcon className='mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400' />
          <div>
            <p className='text-sm font-medium'>The vendor portfolio is empty</p>
            <p className='mt-1 text-xs leading-5 text-muted-foreground'>
              Restore the demonstration dataset from Settings to repopulate the
              overview.
            </p>
          </div>
        </div>
      )}

      <MetricStrip
        metrics={[
          {
            label: 'Monitored vendors',
            value: String(monitored.length),
            detail: `${monitored.length} active or in review of ${state.vendors.length} vendor${state.vendors.length === 1 ? '' : 's'}`,
          },
          {
            label: 'High or critical',
            value: String(highCritical),
            detail:
              highCritical === 1
                ? 'vendor requires attention'
                : 'vendors require attention',
          },
          {
            label: 'Avg. simulated rating',
            value: average.toFixed(1),
            detail: 'out of 100',
          },
          {
            label: 'Overdue assessments',
            value: String(overdue.length),
            detail:
              overdue.length === 0
                ? 'no scheduled reviews past due'
                : overdue.length === 1
                  ? 'scheduled review is past due'
                  : 'scheduled reviews are past due',
          },
          {
            label: 'Monitoring capacity',
            value: `${usage.utilization}%`,
            detail: usage.overCapacity
              ? `${usage.monitoredCount} monitored · ${capacity} slots · over capacity`
              : `${usage.monitoredCount} of ${capacity} slots in use`,
          },
        ]}
      />

      <div className='grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]'>
        <DashboardCard
          title='Priority vendors'
          description='Highest simulated risk scores across active and in-review vendors.'
          footer={
            <Link
              to='/vendors'
              className='text-xs font-medium text-primary hover:underline'
            >
              View all vendors
            </Link>
          }
        >
          {priorityVendors.length === 0 ? (
            <p className='py-6 text-sm text-muted-foreground'>
              No vendors in the portfolio.
            </p>
          ) : (
            <ol className='divide-y'>
              {priorityVendors.map((vendor, index) => (
                <li
                  key={vendor.id}
                  className='flex items-center gap-3 py-3 first:pt-0 last:pb-0'
                >
                  <span className='w-5 shrink-0 text-[11px] font-medium tabular-nums text-muted-foreground'>
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <div className='min-w-0 flex-1'>
                    <p className='truncate text-sm font-medium'>
                      {vendor.name}
                    </p>
                    <p className='truncate text-[11px] text-muted-foreground'>
                      {vendor.category} · {vendor.region}
                    </p>
                  </div>
                  <RiskBadge
                    tier={vendor.riskTier}
                    score={vendor.riskScore}
                  />
                </li>
              ))}
            </ol>
          )}
        </DashboardCard>

        <DashboardCard
          title='Assessment queue'
          description='Overdue reviews and follow-up actions requiring attention.'
          footer={
            <div className='flex w-full flex-col gap-2 sm:flex-row sm:items-center sm:justify-between'>
              <span className='text-[11px] text-muted-foreground'>
                {actionableCount}{' '}
                {actionableCount === 1 ? 'assessment requires' : 'assessments require'}{' '}
                attention.
              </span>
              <Link
                to='/assessments'
                className='text-xs font-medium text-primary hover:underline'
              >
                Open assessment register
              </Link>
            </div>
          }
        >
          {assessmentQueue.length === 0 ? (
            <p className='py-6 text-sm text-muted-foreground'>
              No overdue reviews or follow-ups.
            </p>
          ) : (
            <ul className='divide-y'>
              {assessmentQueue.map((assessment) => (
                <li
                  key={assessment.id}
                  className='flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between'
                >
                  <div className='min-w-0'>
                    <p className='truncate text-sm font-medium'>
                      {assessment.vendorName}
                    </p>
                    <p className='text-[11px] text-muted-foreground'>
                      {formatDate(assessment.assessedAt)} ·{' '}
                      <span
                        className={
                          assessment.queueReason === 'overdue'
                            ? 'font-medium text-amber-700 dark:text-amber-300'
                            : undefined
                        }
                      >
                        {assessment.queueReason === 'overdue'
                          ? 'Review overdue'
                          : 'Follow-up due'}
                      </span>
                    </p>
                  </div>
                  <AssessmentStatusBadge status={assessment.status} />
                </li>
              ))}
            </ul>
          )}
        </DashboardCard>
      </div>

      <div className='grid gap-6 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]'>
        <DashboardCard
          title='Regional risk'
          description='Simulated risk mix across all vendors by operating region.'
          footer={
            <Link
              to='/vendors'
              className='text-xs font-medium text-primary hover:underline'
            >
              Review vendor portfolio
            </Link>
          }
        >
          <RegionalRiskChart
            data={regionalRisk}
            animate={animate}
          />
        </DashboardCard>

        <DashboardCard
          title='Monitoring capacity'
          description='Active and in-review vendors against the configured workspace capacity.'
        >
          <CapacityRadial
            capacity={capacity}
            usage={usage}
          />
        </DashboardCard>
      </div>
    </div>
  );
}
