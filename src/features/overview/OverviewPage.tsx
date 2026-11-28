import { Link } from 'react-router-dom';
import { FileTextIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { DashboardCard } from '@/components/DashboardCard';
import { PageHeader } from '@/components/Page';
import { MetricStrip } from '@/components/MetricStrip';
import { RiskBadge } from '@/components/RiskBadge';
import { RiskBars } from '@/components/RiskBars';
import { AssessmentStatusBadge } from '@/components/StatusBadge';
import { REGIONS } from '@/data/types';
import { averageRating, calculateRiskScore, getRiskTier } from '@/lib/risk';
import { formatDate } from '@/lib/format';
import { useAppStore } from '@/store/app-context';
import {
  selectAssessmentsWithVendors,
  selectRiskCounts,
  selectVendorsByRisk,
} from '@/store/selectors';

export default function OverviewPage() {
  const { state } = useAppStore();
  const monitored = state.vendors.filter((vendor) => vendor.status !== 'inactive');
  const riskCounts = selectRiskCounts(state.vendors);
  const highCritical = riskCounts.high + riskCounts.critical;
  const average = averageRating(state.vendors);
  const capacity = state.preferences.monitoringCapacity;
  const utilization = capacity > 0 ? Math.round((monitored.length / capacity) * 100) : 0;
  const priorityVendors = selectVendorsByRisk(state.vendors).slice(0, 5);
  const latestAssessments = selectAssessmentsWithVendors(state, 5);
  const followUpCount = state.assessments.filter(
    (assessment) => assessment.status === 'follow-up',
  ).length;

  const regionRows = REGIONS.map((region) => {
    const vendors = state.vendors.filter((vendor) => vendor.region === region);
    const elevated = vendors.filter((vendor) => {
      const tier = getRiskTier(calculateRiskScore(vendor));
      return tier === 'high' || tier === 'critical';
    }).length;

    return { region, count: vendors.length, elevated };
  });

  return (
    <div className='space-y-6'>
      <PageHeader
        eyebrow='Workspace'
        title='Security overview'
        description='A consolidated view of the vendor portfolio, simulated risk exposure and monitoring capacity.'
        actions={
          <Button asChild variant='outline' size='sm'>
            <Link to='/reports'>
              <FileTextIcon />
              <span>View reports</span>
            </Link>
          </Button>
        }
      />

      <MetricStrip
        metrics={[
          {
            label: 'Monitored vendors',
            value: String(monitored.length),
            detail: `of ${state.vendors.length} in the portfolio`,
          },
          {
            label: 'High or critical',
            value: String(highCritical),
            detail: highCritical === 1 ? 'vendor requires attention' : 'vendors require attention',
          },
          {
            label: 'Avg. simulated rating',
            value: average.toFixed(1),
            detail: 'out of 100',
          },
          {
            label: 'Monitoring capacity',
            value: `${utilization}%`,
            detail: `${monitored.length} of ${capacity} slots in use`,
          },
        ]}
      />

      <div className='grid gap-6 xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]'>
        <DashboardCard
          title='Priority vendors'
          description='Highest simulated risk scores across the portfolio.'
          footer={
            <Link to='/vendors' className='text-xs font-medium text-primary hover:underline'>
              View all vendors
            </Link>
          }
        >
          {priorityVendors.length === 0 ? (
            <p className='py-6 text-sm text-muted-foreground'>No vendors in the portfolio.</p>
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
                    <p className='truncate text-sm font-medium'>{vendor.name}</p>
                    <p className='truncate text-[11px] text-muted-foreground'>
                      {vendor.category} · {vendor.region}
                    </p>
                  </div>
                  <RiskBadge tier={vendor.riskTier} score={vendor.riskScore} />
                </li>
              ))}
            </ol>
          )}
        </DashboardCard>

        <DashboardCard
          title='Recent assessments'
          description='Latest review activity in the demonstration dataset.'
          footer={
            <Link to='/assessments' className='text-xs font-medium text-primary hover:underline'>
              View all assessments
            </Link>
          }
        >
          {latestAssessments.length === 0 ? (
            <p className='py-6 text-sm text-muted-foreground'>No assessments recorded.</p>
          ) : (
            <ul className='divide-y'>
              {latestAssessments.map((assessment) => (
                <li
                  key={assessment.id}
                  className='flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between'
                >
                  <div className='min-w-0'>
                    <p className='truncate text-sm font-medium'>{assessment.vendorName}</p>
                    <p className='text-[11px] text-muted-foreground'>
                      {formatDate(assessment.assessedAt)} · {assessment.assessor}
                    </p>
                  </div>
                  <AssessmentStatusBadge status={assessment.status} />
                </li>
              ))}
            </ul>
          )}
        </DashboardCard>
      </div>

      <div className='grid gap-6 lg:grid-cols-2'>
        <DashboardCard
          title='Risk distribution'
          description='Simulated exposure across all vendors in the workspace.'
        >
          <RiskBars counts={riskCounts} total={state.vendors.length} />
          <p className='mt-5 border-t pt-4 text-[11px] text-muted-foreground'>
            {followUpCount} {followUpCount === 1 ? 'assessment requires' : 'assessments require'} follow-up.
          </p>
        </DashboardCard>

        <DashboardCard
          title='Regional exposure'
          description='Vendors and elevated risk by operating region.'
        >
          <ul className='divide-y'>
            {regionRows.map((row) => (
              <li key={row.region} className='py-3 first:pt-0 last:pb-0'>
                <div className='flex items-center justify-between gap-3 text-xs'>
                  <span className='font-medium'>{row.region}</span>
                  <span className='tabular-nums text-muted-foreground'>{row.count}</span>
                </div>
                <div className='mt-2 flex items-center gap-3'>
                  <div className='h-1.5 flex-1 overflow-hidden rounded-full bg-muted'>
                    <div
                      aria-hidden='true'
                      className='h-full rounded-full bg-primary/70'
                      style={{
                        width: `${state.vendors.length === 0 ? 0 : Math.round((row.count / state.vendors.length) * 100)}%`,
                      }}
                    />
                  </div>
                  <span className='w-24 text-right text-[11px] text-muted-foreground'>
                    {row.elevated} elevated
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </DashboardCard>
      </div>
    </div>
  );
}
