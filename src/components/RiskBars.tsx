import { RISK_TIER_LABELS, type RiskTier } from '@/lib/risk';

const ORDER: readonly RiskTier[] = ['critical', 'high', 'medium', 'low'];

type RiskBarsProps = {
  counts: Record<RiskTier, number>;
  total: number;
};

export function RiskBars({ counts, total }: RiskBarsProps) {
  return (
    <div className='space-y-3'>
      {ORDER.map((tier) => {
        const count = counts[tier];
        const width = total === 0 ? 0 : Math.round((count / total) * 100);

        return (
          <div
            key={tier}
            className='grid grid-cols-[64px_minmax(0,1fr)_64px] items-center gap-3'
          >
            <span className='flex items-center gap-1.5 text-xs font-medium text-foreground'>
              <span
                aria-hidden='true'
                className='size-2 shrink-0 rounded-[2px]'
                style={{ backgroundColor: `var(--risk-${tier})` }}
              />
              <span>{RISK_TIER_LABELS[tier]}</span>
            </span>
            <div className='h-2 overflow-hidden rounded-[3px] bg-muted/80'>
              <div
                aria-hidden='true'
                className='h-full rounded-[3px] transition-[width] duration-300 ease-[cubic-bezier(0.2,0,0,1)]'
                style={{
                  width: `${width}%`,
                  backgroundColor: `var(--risk-${tier})`,
                }}
              />
            </div>
            <span className='text-right text-xs tabular-nums'>
              <span className='font-semibold text-foreground'>{count}</span>
              <span className='ml-1 text-[11px] text-muted-foreground'>
                ({width}%)
              </span>
            </span>
          </div>
        );
      })}
    </div>
  );
}
