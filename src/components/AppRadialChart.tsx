import type { CapacityUsage } from '@/store/selectors';

const RADIUS = 46;
const STROKE = 12;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type CapacityRadialProps = {
  capacity: number;
  usage: CapacityUsage;
};

export function CapacityRadial({ capacity, usage }: CapacityRadialProps) {
  const fraction = capacity > 0 ? Math.min(usage.used / capacity, 1) : 0;
  const dash = fraction * CIRCUMFERENCE;
  const overflow = usage.monitoredCount - capacity;
  const summary = usage.overCapacity
    ? `Monitoring capacity ${usage.utilization} percent. ${usage.monitoredCount} vendor${usage.monitoredCount === 1 ? '' : 's'} monitored against ${capacity} slots; capacity exceeded by ${overflow}.`
    : `Monitoring capacity ${usage.utilization} percent. ${usage.used} of ${capacity} slots in use, ${usage.available} available.`;

  return (
    <figure
      aria-label='Monitoring capacity'
      className='min-w-0'
    >
      <div className='relative mx-auto h-[212px] w-full max-w-[250px]'>
        <svg
          viewBox='0 0 120 120'
          role='img'
          aria-label={summary}
          className='size-full -rotate-90'
        >
          <title>{summary}</title>
          <circle
            cx='60'
            cy='60'
            r={RADIUS}
            fill='none'
            stroke='var(--muted)'
            strokeWidth={STROKE}
          />
          {dash > 0 && (
            <circle
              cx='60'
              cy='60'
              r={RADIUS}
              fill='none'
              stroke='var(--chart-3)'
              strokeWidth={STROKE}
              strokeLinecap='round'
              strokeDasharray={`${dash} ${CIRCUMFERENCE}`}
            />
          )}
        </svg>

        <div
          aria-hidden='true'
          className='pointer-events-none absolute inset-0 flex flex-col items-center justify-center'
        >
          <span className='text-3xl font-semibold tracking-tight tabular-nums'>
            {usage.utilization}%
          </span>
          <span className='mt-1 text-[11px] text-muted-foreground'>
            of capacity
          </span>
        </div>
      </div>

      <dl className='grid grid-cols-3 gap-2 border-t pt-4 text-center'>
        <div>
          <dt className='text-[10px] uppercase tracking-[0.08em] text-muted-foreground'>
            In use
          </dt>
          <dd className='mt-1 text-sm font-semibold tabular-nums'>
            {usage.used}
          </dd>
        </div>
        <div>
          <dt className='text-[10px] uppercase tracking-[0.08em] text-muted-foreground'>
            Available
          </dt>
          <dd className='mt-1 text-sm font-semibold tabular-nums'>
            {usage.available}
          </dd>
        </div>
        <div>
          <dt className='text-[10px] uppercase tracking-[0.08em] text-muted-foreground'>
            Capacity
          </dt>
          <dd className='mt-1 text-sm font-semibold tabular-nums'>
            {capacity}
          </dd>
        </div>
      </dl>

      {usage.overCapacity && (
        <p className='mt-3 text-xs text-amber-700 dark:text-amber-300'>
          Capacity exceeded by {overflow} {overflow === 1 ? 'slot' : 'slots'}.
        </p>
      )}

      <figcaption className='sr-only'>{summary}</figcaption>
    </figure>
  );
}
