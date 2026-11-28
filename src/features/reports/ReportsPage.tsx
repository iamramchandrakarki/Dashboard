import { DashboardCard } from '@/components/DashboardCard';
import { MetricStrip } from '@/components/MetricStrip';
import { PageHeader } from '@/components/Page';
import { RiskBars } from '@/components/RiskBars';
import { REGIONS } from '@/data/types';
import { averageRating, calculateRiskScore, getRiskTier } from '@/lib/risk';
import { useAppStore } from '@/store/app-context';
import { selectRiskCounts } from '@/store/selectors';

export default function ReportsPage() {
  const { state } = useAppStore();
  const counts = selectRiskCounts(state.vendors);
  const highCritical = counts.high + counts.critical;
  const monitored = state.vendors.filter((vendor) => vendor.status !== 'inactive').length;
  const capacity = state.preferences.monitoringCapacity;
  const coverage = capacity > 0 ? Math.round((monitored / capacity) * 100) : 0;
  const average = averageRating(state.vendors);

  const assessmentCounts = {
    completed: state.assessments.filter((assessment) => assessment.status === 'completed').length,
    'follow-up': state.assessments.filter((assessment) => assessment.status === 'follow-up').length,
    scheduled: state.assessments.filter((assessment) => assessment.status === 'scheduled').length,
  };

  const regionRows = REGIONS.map((region) => {
    const vendors = state.vendors.filter((vendor) => vendor.region === region);
    const elevated = vendors.filter((vendor) => {
      const tier = getRiskTier(calculateRiskScore(vendor));
      return tier === 'high' || tier === 'critical';
    }).length;
    const sensitive = vendors.filter((vendor) => vendor.dataAccess === 'sensitive').length;

    return { region, total: vendors.length, elevated, sensitive };
  });

  return (
    <div className='space-y-6'>
      <PageHeader
        eyebrow='Reporting'
        title='Reports'
        description='Portfolio-level summaries generated from the local demonstration dataset. No external reporting service is connected.'
      />

      <MetricStrip
        metrics={[
          { label: 'High or critical', value: String(highCritical), detail: 'vendors in the current portfolio' },
          { label: 'Follow-ups', value: String(assessmentCounts['follow-up']), detail: 'assessments requiring action' },
          { label: 'Avg. simulated rating', value: average.toFixed(1), detail: 'across all vendors' },
          { label: 'Monitoring coverage', value: `${coverage}%`, detail: `${monitored} of ${capacity} slots` },
        ]}
      />

      <div className='grid gap-6 lg:grid-cols-2'>
        <DashboardCard
          title='Portfolio risk profile'
          description='Distribution of simulated risk tiers across all vendors.'
        >
          <RiskBars counts={counts} total={state.vendors.length} />
          <div className='mt-5 grid grid-cols-2 gap-3 border-t pt-4 text-xs'>
            <div>
              <p className='text-muted-foreground'>Vendors assessed</p>
              <p className='mt-1 text-lg font-semibold tabular-nums'>
                {new Set(state.assessments.map((assessment) => assessment.vendorId)).size}
              </p>
            </div>
            <div>
              <p className='text-muted-foreground'>Assessment records</p>
              <p className='mt-1 text-lg font-semibold tabular-nums'>{state.assessments.length}</p>
            </div>
          </div>
        </DashboardCard>

        <DashboardCard
          title='Assessment outcomes'
          description='Status of all assessment records in the demonstration workspace.'
        >
          <dl className='space-y-4'>
            {[
              { key: 'completed', label: 'Completed', value: assessmentCounts.completed },
              { key: 'follow-up', label: 'Follow-up required', value: assessmentCounts['follow-up'] },
              { key: 'scheduled', label: 'Scheduled', value: assessmentCounts.scheduled },
            ].map((row) => {
              const percentage =
                state.assessments.length === 0
                  ? 0
                  : Math.round((row.value / state.assessments.length) * 100);

              return (
                <div key={row.key}>
                  <div className='flex items-center justify-between gap-3 text-xs'>
                    <dt className='font-medium'>{row.label}</dt>
                    <dd className='tabular-nums text-muted-foreground'>
                      {row.value} · {percentage}%
                    </dd>
                  </div>
                  <div className='mt-2 h-1.5 overflow-hidden rounded-full bg-muted'>
                    <div
                      aria-hidden='true'
                      className='h-full rounded-full bg-primary/70'
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </dl>
          <p className='mt-5 border-t pt-4 text-[11px] leading-5 text-muted-foreground'>
            Follow-up records identify assessments that need additional evidence or remediation
            before the review can be closed.
          </p>
        </DashboardCard>
      </div>

      <DashboardCard
        title='Regional coverage'
        description='Vendor distribution and sensitive-data exposure by operating region.'
        contentClassName='p-0'
      >
        <div className='overflow-x-auto'>
          <table className='w-full min-w-[560px] text-sm'>
            <caption className='sr-only'>
              Vendor counts, elevated-risk vendors and sensitive-data vendors by region.
            </caption>
            <thead className='border-b bg-muted/40 text-left'>
              <tr className='text-[10px] uppercase tracking-[0.12em] text-muted-foreground'>
                <th scope='col' className='px-5 py-3 font-medium'>Region</th>
                <th scope='col' className='px-4 py-3 text-right font-medium'>Vendors</th>
                <th scope='col' className='px-4 py-3 text-right font-medium'>Elevated risk</th>
                <th scope='col' className='px-4 py-3 text-right font-medium'>Sensitive data</th>
              </tr>
            </thead>
            <tbody className='divide-y'>
              {regionRows.map((row) => (
                <tr key={row.region} className='transition-colors hover:bg-muted/30'>
                  <th scope='row' className='px-5 py-3.5 text-left text-xs font-medium'>
                    {row.region}
                  </th>
                  <td className='px-4 py-3.5 text-right text-xs tabular-nums'>{row.total}</td>
                  <td className='px-4 py-3.5 text-right text-xs tabular-nums'>
                    {row.elevated}
                  </td>
                  <td className='px-4 py-3.5 text-right text-xs tabular-nums'>{row.sensitive}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DashboardCard>

      <div className='rounded-xl border bg-muted/30 p-5'>
        <h2 className='text-xs font-semibold uppercase tracking-[0.12em] text-muted-foreground'>
          Demonstration methodology
        </h2>
        <p className='mt-2 max-w-3xl text-xs leading-5 text-muted-foreground'>
          Risk starts at 100 minus the simulated vendor rating. Tier 1 adds 10 points,
          Tier 2 adds 5, and sensitive-data access adds 5. The result is clamped to 0–100.
          Low is 0–24, medium 25–49, high 50–74 and critical 75–100.
        </p>
      </div>
    </div>
  );
}
