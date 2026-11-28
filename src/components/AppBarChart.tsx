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
      <div className='grid h-[232px] place-items-center rounded-md border border-dashed bg-muted/20 px-6 text-center'>
        <div>
          <p className='text-[13px] font-medium text-foreground'>
            No regional data
          </p>
          <p className='mt-1 text-xs text-muted-foreground'>
            Restore the demonstration data from Settings to populate this chart.
          </p>
        </div>
      </div>
    );
  }

  return (
    <figure aria-label='Regional risk by operating region' className='min-w-0'>
      <div className='space-y-4'>
        {data.map((row) => (
          <div key={row.region} className='group'>
            <div className='flex items-baseline justify-between gap-3'>
              <span className='text-xs font-medium text-foreground'>
                {row.region}
              </span>
              <span className='text-[11px] tabular-nums text-muted-foreground'>
                <span className='font-medium text-foreground'>{row.total}</span>{' '}
                {row.total === 1 ? 'vendor' : 'vendors'}
                <span className='mx-1.5 text-border'>|</span>
                <span
                  className={cn(
                    row.elevated > 0 &&
                      'font-medium text-orange-800 dark:text-orange-300',
                  )}
                >
                  {row.elevated} elevated
                </span>
              </span>
            </div>
            <div
              aria-hidden='true'
              className='mt-2 h-2.5 overflow-hidden rounded-[4px] bg-muted/80'
            >
              <div
                className={cn(
                  'flex h-full gap-[2px]',
                  animate &&
                    'transition-[width] duration-300 ease-[cubic-bezier(0.2,0,0,1)]',
                )}
                style={{ width: `${(row.total / maxTotal) * 100}%` }}
              >
                {CHART_TIERS.map((tier) => {
                  const count = row[tier];
                  if (count === 0) return null;

                  return (
                    <span
                      key={tier}
                      title={`${row.region}: ${RISK_TIER_LABELS[tier]} (${count})`}
                      className='h-full rounded-[2px] opacity-92 transition-opacity duration-150 group-hover:opacity-100'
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
        className='mt-5 grid grid-cols-2 gap-2 border-t pt-4 text-xs sm:grid-cols-4'
      >
        {CHART_TIERS.map((tier) => {
          const count = data.reduce((sum, row) => sum + row[tier], 0);
          const share = total > 0 ? Math.round((count / total) * 100) : 0;

          return (
            <li
              key={tier}
              className='flex items-center justify-between gap-2 rounded-md bg-muted/40 px-2.5 py-1.5 sm:flex-col sm:items-start sm:gap-1'
            >
              <span className='flex items-center gap-1.5 text-[11px] text-muted-foreground'>
                <span
                  aria-hidden='true'
                  className='size-2 shrink-0 rounded-[2px]'
                  style={{ backgroundColor: `var(--risk-${tier})` }}
                />
                {RISK_TIER_LABELS[tier]}
              </span>
              <span className='text-xs font-semibold tabular-nums text-foreground'>
                {count}
                <span className='ml-1 text-[10px] font-normal text-muted-foreground'>
                  ({share}%)
                </span>
              </span>
            </li>
          );
        })}
      </ul>

      <figcaption className='sr-only'>Regional risk. {summary}.</figcaption>
    </figure>
  );
}
