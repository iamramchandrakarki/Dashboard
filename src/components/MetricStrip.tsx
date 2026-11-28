export type Metric = {
  label: string;
  value: string;
  detail: string;
};

export function MetricStrip({ metrics }: { metrics: readonly Metric[] }) {
  return (
    <dl className='grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border shadow-xs xl:grid-cols-4'>
      {metrics.map((metric) => (
        <div key={metric.label} className='min-w-0 bg-card p-4 sm:p-5'>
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
