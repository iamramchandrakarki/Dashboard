import { cn } from '@/lib/utils';
import { RISK_TIER_LABELS, type RiskTier } from '@/lib/risk';
import type { RegionRisk } from '@/store/selectors';

const CHART_TIERS: readonly RiskTier[] = ['critical', 'high', 'medium', 'low'];

type RegionalRiskChartProps = {
  data: readonly RegionRisk[];
  animate: boolean;
};

export function RegionalRiskChart({ data, animate }: RegionalRiskChartProps) {
  const total = data.reduce((sum, row) => sum + row.total, 0);
  const maxTotal = Math.max(...data.map((row) => row.total), 1);
  const summary = data
    .map(
      (row) =>
        `${row.region}: ${row.total} vendor${row.total === 1 ? '' : 's'}; ${row.critical} critical, ${row.high} high, ${row.medium} medium, ${row.low} low`,
    )
    .join('. ');

  if (total === 0) {
    return (
      <div className='grid h-[248px] place-items-center rounded-lg border border-dashed bg-muted/20 px-6 text-center'>
        <div>
          <p className='text-sm font-medium'>No regional data</p>
          <p className='mt-1 text-xs text-muted-foreground'>
            Restore the demonstration data from Settings to populate this chart.
          </p>
        </div>
      </div>
    );
  }

  return (
    <figure
      aria-label='Regional risk by operating region'
      className='min-w-0'
    >
      <div className='space-y-4'>
        {data.map((row) => (
          <div key={row.region}>
            <div className='flex items-baseline justify-between gap-3'>
              <span className='text-xs font-medium'>{row.region}</span>
              <span className='text-[11px] text-muted-foreground'>
                {row.total} {row.total === 1 ? 'vendor' : 'vendors'} ·{' '}
                {row.elevated} elevated
              </span>
            </div>
            <div
              aria-hidden='true'
              className='mt-2 h-3 overflow-hidden rounded-full bg-muted/70'
            >
              <div
                className={cn(
                  'flex h-full',
                  animate && 'transition-[width] duration-500',
                )}
                style={{ width: `${(row.total / maxTotal) * 100}%` }}
              >
                {CHART_TIERS.map((tier) => {
                  const count = row[tier];
                  if (count === 0) return null;

                  return (
                    <span
                      key={tier}
                      title={`${row.region}: ${RISK_TIER_LABELS[tier]} ${count}`}
                      className='h-full first:rounded-l-full last:rounded-r-full'
                      style={{
                        backgroundColor: `var(--risk-${tier})`,
                        width: `${(count / row.total) * 100}%`,
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        ))}
      </div>

      <ul
        aria-label='Portfolio risk totals'
        className='mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t pt-4 text-[11px]'
      >
        {CHART_TIERS.map((tier) => {
          const count = data.reduce((sum, row) => sum + row[tier], 0);

          return (
            <li
              key={tier}
              className='flex items-center justify-between gap-2'
            >
              <span className='flex items-center gap-2 text-muted-foreground'>
                <span
                  aria-hidden='true'
                  className='size-2 rounded-sm'
                  style={{ backgroundColor: `var(--risk-${tier})` }}
                />
                {RISK_TIER_LABELS[tier]}
              </span>
              <span className='font-medium tabular-nums'>{count}</span>
            </li>
          );
        })}
      </ul>

      <figcaption className='sr-only'>Regional risk. {summary}.</figcaption>
    </figure>
  );
}
