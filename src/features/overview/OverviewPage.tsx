import { Link } from 'react-router-dom';
import {
  ArrowRightIcon,
  ChevronRightIcon,
  FileTextIcon,
  TriangleAlertIcon,
} from 'lucide-react';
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
import { cn } from '@/lib/utils';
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
    <div className='space-y-5'>
      <PageHeader
        title='Security overview'
        description='Consolidated posture across monitored vendors, simulated risk exposure and review workload.'
        actions={
          <Button asChild variant='outline' size='sm'>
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
          className='flex items-start gap-3 rounded-lg border border-dashed bg-card p-5'
        >
          <TriangleAlertIcon className='mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400' />
          <div className='flex-1'>
            <p className='text-[13px] font-medium text-foreground'>
              The vendor portfolio is empty
            </p>
            <p className='mt-1 text-xs leading-5 text-muted-foreground'>
              Restore the demonstration dataset from Settings to repopulate the
              overview.
            </p>
          </div>
          <Button asChild variant='outline' size='sm'>
            <Link to='/settings'>Open settings</Link>
          </Button>
        </div>
      )}

      <MetricStrip
        metrics={[
          {
            label: 'Monitored vendors',
            value: String(monitored.length),
            detail: `${monitored.length} active or in review of ${state.vendors.length} vendor${state.vendors.length === 1 ? '' : 's'}`,
            tooltip:
              'Counts vendors currently marked Active or Under review. Inactive vendors are excluded.',
          },
          {
            label: 'High or critical',
            value: String(highCritical),
            detail:
              highCritical === 1
                ? 'vendor requires attention'
                : 'vendors require attention',
            tone: highCritical > 0 ? 'danger' : 'default',
            tooltip:
              'Vendors whose combined simulated rating, criticality and data access score reaches High or Critical.',
          },
          {
            label: 'Avg. simulated rating',
            value: average.toFixed(1),
            detail: 'out of 100',
            tooltip:
              'Mean simulated security rating across all vendors in the current workspace.',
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
            tone: overdue.length > 0 ? 'warning' : 'default',
            tooltip:
              'Scheduled security reviews whose target date is earlier than today.',
          },
          {
            label: 'Monitoring capacity',
            value: `${usage.utilization}%`,
            detail: usage.overCapacity
              ? `${usage.monitoredCount} monitored · ${capacity} slots · over capacity`
              : `${usage.monitoredCount} of ${capacity} slots in use`,
            tone:
              usage.overCapacity || usage.utilization >= 85
                ? 'warning'
                : 'default',
            tooltip:
              'Monitored vendors divided by the slot limit configured in Settings.',
          },
        ]}
      />

      <div className='grid gap-5 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]'>
        <DashboardCard
          title='Priority vendors'
          description='Highest simulated risk scores among active and in-review vendors.'
          contentClassName='p-0'
          footer={
            <Link
              to='/vendors'
              className='inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline'
            >
              <span>View all vendors</span>
              <ArrowRightIcon aria-hidden='true' className='size-3' />
            </Link>
          }
        >
          {priorityVendors.length === 0 ? (
            <p className='px-5 py-8 text-center text-xs text-muted-foreground'>
              No vendors in the portfolio.
            </p>
          ) : (
            <ol className='divide-y'>
              {priorityVendors.map((vendor, index) => (
                <li key={vendor.id}>
                  <Link
                    to={`/vendors/${vendor.id}`}
                    className='group flex items-center gap-3 px-5 py-3 transition-colors duration-150 hover:bg-muted/45 focus-visible:bg-muted/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring'
                  >
                    <span className='w-5 shrink-0 text-[11px] font-medium tabular-nums text-muted-foreground'>
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <div className='min-w-0 flex-1'>
                      <p className='truncate text-[13px] font-medium text-foreground transition-colors group-hover:text-primary'>
                        {vendor.name}
                      </p>
                      <p className='mt-0.5 truncate text-[11px] text-muted-foreground'>
                        {vendor.category} · {vendor.region} · Rating{' '}
                        <span className='tabular-nums'>{vendor.rating}</span>
                      </p>
                    </div>
                    <RiskBadge
                      tier={vendor.riskTier}
                      score={vendor.riskScore}
                    />
                    <ChevronRightIcon
                      aria-hidden='true'
                      className='size-3.5 shrink-0 text-muted-foreground/50 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-foreground'
                    />
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </DashboardCard>

        <DashboardCard
          title='Assessment queue'
          description='Overdue reviews and open follow-up actions prioritized by date.'
          contentClassName='p-0'
          footer={
            <div className='flex w-full flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between'>
              <span className='text-[11px] tabular-nums text-muted-foreground'>
                {actionableCount}{' '}
                {actionableCount === 1
                  ? 'assessment requires'
                  : 'assessments require'}{' '}
                attention.
              </span>
              <Link
                to='/assessments'
                className='inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline'
              >
                <span>Open assessment register</span>
                <ArrowRightIcon aria-hidden='true' className='size-3' />
              </Link>
            </div>
          }
        >
          {assessmentQueue.length === 0 ? (
            <p className='px-5 py-8 text-center text-xs text-muted-foreground'>
              No overdue reviews or follow-ups.
            </p>
          ) : (
            <ul className='divide-y'>
              {assessmentQueue.map((assessment) => {
                const isOverdue = assessment.queueReason === 'overdue';

                return (
                  <li key={assessment.id}>
                    <Link
                      to={`/vendors/${assessment.vendorId}`}
                      className={cn(
                        'group relative flex flex-col gap-2 px-5 py-3 transition-colors duration-150 hover:bg-muted/45 focus-visible:bg-muted/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:flex-row sm:items-center sm:justify-between',
                        isOverdue &&
                          'before:absolute before:inset-y-2.5 before:left-0 before:w-[2.5px] before:rounded-r-full before:bg-amber-500 dark:before:bg-amber-400',
                      )}
                    >
                      <div className='min-w-0'>
                        <p className='truncate text-[13px] font-medium text-foreground transition-colors group-hover:text-primary'>
                          {assessment.vendorName}
                        </p>
                        <p className='mt-0.5 text-[11px] text-muted-foreground'>
                          <span className='tabular-nums'>
                            {formatDate(assessment.assessedAt)}
                          </span>{' '}
                          ·{' '}
                          <span
                            className={cn(
                              isOverdue &&
                                'font-medium text-amber-800 dark:text-amber-300',
                            )}
                          >
                            {isOverdue ? 'Review overdue' : 'Follow-up due'}
                          </span>
                        </p>
                      </div>
                      <AssessmentStatusBadge status={assessment.status} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </DashboardCard>
      </div>

      <div className='grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]'>
        <DashboardCard
          title='Regional risk'
          description='Simulated risk mix across all vendors by operating region.'
          footer={
            <Link
              to='/vendors'
              className='inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline'
            >
              <span>Review vendor portfolio</span>
              <ArrowRightIcon aria-hidden='true' className='size-3' />
            </Link>
          }
        >
          <RegionalRiskChart data={regionalRisk} animate={animate} />
        </DashboardCard>

        <DashboardCard
          title='Monitoring capacity'
          description='Active and in-review vendors against the configured workspace slot limit.'
        >
          <CapacityRadial
            capacity={capacity}
            usage={usage}
            animate={animate}
          />
        </DashboardCard>
      </div>
    </div>
  );
}
