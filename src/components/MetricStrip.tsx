import { InfoIcon } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

export type MetricTone = 'default' | 'warning' | 'danger';

export type Metric = {
  label: string;
  value: string;
  detail: string;
  tone?: MetricTone;
  tooltip?: string;
};

const TONE_DOT: Record<MetricTone, string> = {
  default: '',
  warning: 'bg-amber-500 dark:bg-amber-400',
  danger: 'bg-orange-600 dark:bg-orange-400',
};

const TONE_VALUE: Record<MetricTone, string> = {
  default: 'text-foreground',
  warning: 'text-amber-700 dark:text-amber-300',
  danger: 'text-orange-700 dark:text-orange-300',
};

export function MetricStrip({ metrics }: { metrics: readonly Metric[] }) {
  const fiveMetrics = metrics.length > 4;

  return (
    <dl
      className={cn(
        'vrc-surface grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border',
        fiveMetrics ? 'md:grid-cols-6 lg:grid-cols-5' : 'xl:grid-cols-4',
      )}
    >
      {metrics.map((metric, index) => {
        const tone = metric.tone ?? 'default';

        return (
          <div
            key={metric.label}
            className={cn(
              'min-w-0 bg-card px-4 py-3.5 sm:px-5 sm:py-4',
              fiveMetrics && index < 3 && 'md:col-span-2 lg:col-span-1',
              fiveMetrics && index === 3 && 'md:col-span-3 lg:col-span-1',
              fiveMetrics &&
                index === 4 &&
                'col-span-2 md:col-span-3 lg:col-span-1',
            )}
          >
            <dt className='flex items-center justify-between gap-1.5 text-xs font-medium text-muted-foreground'>
              <span className='flex min-w-0 items-center gap-1.5'>
                {tone !== 'default' && (
                  <span
                    aria-hidden='true'
                    className={cn('size-1.5 shrink-0 rounded-full', TONE_DOT[tone])}
                  />
                )}
                <span className='truncate'>{metric.label}</span>
              </span>
              {metric.tooltip && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type='button'
                      aria-label={`About ${metric.label}`}
                      className='shrink-0 rounded-sm p-0.5 text-muted-foreground/70 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
                    >
                      <InfoIcon className='size-3.5' />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent side='top'>{metric.tooltip}</TooltipContent>
                </Tooltip>
              )}
            </dt>
            <dd
              className={cn(
                'mt-2 text-2xl font-semibold tracking-[-0.025em] tabular-nums sm:text-[26px]',
                TONE_VALUE[tone],
              )}
            >
              {metric.value}
            </dd>
            <dd className='mt-1 text-[11px] leading-4 text-muted-foreground'>
              {metric.detail}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}
