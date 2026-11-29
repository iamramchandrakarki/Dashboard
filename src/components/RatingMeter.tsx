import { cn } from '@/lib/utils';

type RatingMeterProps = {
  rating: number;
  className?: string;
};

function barTone(rating: number) {
  if (rating >= 80) return 'bg-emerald-600 dark:bg-emerald-400';
  if (rating >= 60) return 'bg-amber-500 dark:bg-amber-400';
  if (rating >= 45) return 'bg-orange-500 dark:bg-orange-400';
  return 'bg-rose-600 dark:bg-rose-400';
}

export function RatingMeter({ rating, className }: RatingMeterProps) {
  const clamped = Math.max(0, Math.min(100, rating));

  return (
    <span
      className={cn('inline-flex items-center justify-end gap-2', className)}
    >
      <span
        aria-hidden='true'
        className='hidden h-1.5 w-11 overflow-hidden rounded-full bg-muted lg:inline-block'
      >
        <span
          className={cn('block h-full rounded-full', barTone(clamped))}
          style={{ width: `${clamped}%` }}
        />
      </span>
      <span className='min-w-[2ch] text-right text-xs font-medium tabular-nums text-foreground'>
        {rating}
      </span>
    </span>
  );
}
