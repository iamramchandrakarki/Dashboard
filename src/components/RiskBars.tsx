import { RISK_TIER_LABELS, type RiskTier } from '@/lib/risk';
import { cn } from '@/lib/utils';

const ORDER: readonly { tier: RiskTier; bar: string }[] = [
  { tier: 'critical', bar: 'bg-rose-500' },
  { tier: 'high', bar: 'bg-orange-500' },
  { tier: 'medium', bar: 'bg-amber-500' },
  { tier: 'low', bar: 'bg-emerald-500' },
];

type RiskBarsProps = {
  counts: Record<RiskTier, number>;
  total: number;
};

export function RiskBars({ counts, total }: RiskBarsProps) {
  return (
    <div className='space-y-3.5'>
      {ORDER.map(({ tier, bar }) => {
        const count = counts[tier];
        const width = total === 0 ? 0 : Math.round((count / total) * 100);

        return (
          <div key={tier} className='grid grid-cols-[62px_minmax(0,1fr)_38px] items-center gap-3'>
            <span className='text-xs font-medium'>{RISK_TIER_LABELS[tier]}</span>
            <div className='h-2 overflow-hidden rounded-full bg-muted'>
              <div
                aria-hidden='true'
                className={cn('h-full rounded-full transition-[width] duration-300', bar)}
                style={{ width: `${width}%` }}
              />
            </div>
            <span className='text-right text-xs font-medium tabular-nums text-muted-foreground'>
              {count}
            </span>
          </div>
        );
      })}
    </div>
  );
}
