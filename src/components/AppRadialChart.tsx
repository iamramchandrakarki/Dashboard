import { cn } from '@/lib/utils';
import type { CapacityUsage } from '@/store/selectors';

const RADIUS = 47;
const STROKE = 9;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

type CapacityRadialProps = {
  capacity: number;
  usage: CapacityUsage;
  animate?: boolean;
};

export function CapacityRadial({
  capacity,
  usage,
  animate = false,
}: CapacityRadialProps) {
  const fraction = capacity > 0 ? Math.min(usage.used / capacity, 1) : 0;
  const dash = fraction * CIRCUMFERENCE;
  const overflow = usage.monitoredCount - capacity;
  const strokeColor = usage.overCapacity
    ? 'var(--risk-critical)'
    : usage.utilization >= 85
      ? 'var(--risk-high)'
      : 'var(--chart-3)';
  const summary = usage.overCapacity
    ? `Monitoring capacity ${usage.utilization} percent. ${usage.monitoredCount} vendor${usage.monitoredCount === 1 ? '' : 's'} monitored against ${capacity} slots; capacity exceeded by ${overflow}.`
    : `Monitoring capacity ${usage.utilization} percent. ${usage.used} of ${capacity} slots in use, ${usage.available} available.`;

  return (
    <figure aria-label='Monitoring capacity' className='min-w-0'>
      <div className='relative mx-auto h-[196px] w-full max-w-[220px]'>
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
          <circle
            cx='60'
            cy='60'
            r={RADIUS - 8}
            fill='none'
            stroke='var(--border)'
            strokeWidth='0.75'
            strokeDasharray='2 4'
          />
          {dash > 0 && (
            <circle
              cx='60'
              cy='60'
              r={RADIUS}
              fill='none'
              stroke={strokeColor}
              strokeWidth={STROKE}
              strokeLinecap='round'
              strokeDasharray={`${dash} ${CIRCUMFERENCE}`}
              className={cn(
                animate &&
                  'transition-[stroke-dasharray] duration-300 ease-[cubic-bezier(0.2,0,0,1)]',
              )}
            />
          )}
        </svg>

        <div
          aria-hidden='true'
          className='pointer-events-none absolute inset-0 flex flex-col items-center justify-center'
        >
          <span className='text-[28px] font-semibold tracking-[-0.03em] tabular-nums text-foreground'>
            {usage.utilization}%
          </span>
          <span className='mt-0.5 text-[11px] text-muted-foreground'>
            of capacity
          </span>
        </div>
      </div>

      <dl className='mt-2 grid grid-cols-3 gap-px overflow-hidden rounded-md border bg-border text-center'>
        <div className='bg-card px-2 py-2.5'>
          <dt className='text-[11px] text-muted-foreground'>In use</dt>
          <dd className='mt-0.5 text-sm font-semibold tabular-nums text-foreground'>
            {usage.used}
          </dd>
        </div>
        <div className='bg-card px-2 py-2.5'>
          <dt className='text-[11px] text-muted-foreground'>Available</dt>
          <dd className='mt-0.5 text-sm font-semibold tabular-nums text-foreground'>
            {usage.available}
          </dd>
        </div>
        <div className='bg-card px-2 py-2.5'>
          <dt className='text-[11px] text-muted-foreground'>Capacity</dt>
          <dd className='mt-0.5 text-sm font-semibold tabular-nums text-foreground'>
            {capacity}
          </dd>
        </div>
      </dl>

      {usage.overCapacity && (
        <p className='mt-3 rounded-md border border-rose-600/25 bg-rose-500/[0.08] px-3 py-2 text-xs font-medium text-rose-800 dark:border-rose-400/25 dark:text-rose-200'>
          Capacity exceeded by {overflow} {overflow === 1 ? 'slot' : 'slots'}.
        </p>
      )}

      <figcaption className='sr-only'>{summary}</figcaption>
    </figure>
  );
}
