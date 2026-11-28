import { cn } from '@/lib/utils';

export type Metric = {
  label: string;
  value: string;
  detail: string;
};

export function MetricStrip({ metrics }: { metrics: readonly Metric[] }) {
  const fiveMetrics = metrics.length > 4;

  return (
    <dl
      className={cn(
        'grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border shadow-xs',
        fiveMetrics ? 'md:grid-cols-6 lg:grid-cols-5' : 'xl:grid-cols-4',
      )}
    >
      {metrics.map((metric, index) => (
        <div
          key={metric.label}
          className={cn(
            'min-w-0 bg-card p-4 sm:p-5',
            fiveMetrics && index < 3 && 'md:col-span-2 lg:col-span-1',
            fiveMetrics && index === 3 && 'md:col-span-3 lg:col-span-1',
            fiveMetrics &&
              index === 4 &&
              'col-span-2 md:col-span-3 lg:col-span-1',
          )}
        >
          <dt className='text-[11px] font-medium uppercase tracking-[0.08em] text-muted-foreground'>
            {metric.label}
          </dt>
          <dd className='mt-2 text-2xl font-semibold tracking-tight tabular-nums sm:text-[26px]'>
            {metric.value}
          </dd>
          <dd className='mt-1.5 text-[11px] leading-4 text-muted-foreground'>
            {metric.detail}
          </dd>
        </div>
      ))}
    </dl>
  );
}
