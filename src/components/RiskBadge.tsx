import { RISK_TIER_LABELS, type RiskTier } from '@/lib/risk';
import { cn } from '@/lib/utils';

const TIER_STYLES: Record<RiskTier, string> = {
  low: 'border-emerald-700/20 bg-emerald-600/[0.08] text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-400/[0.1] dark:text-emerald-300',
  medium:
    'border-amber-700/25 bg-amber-500/[0.1] text-amber-800 dark:border-amber-400/25 dark:bg-amber-400/[0.1] dark:text-amber-300',
  high: 'border-orange-700/25 bg-orange-500/[0.1] text-orange-800 dark:border-orange-400/25 dark:bg-orange-400/[0.12] dark:text-orange-300',
  critical:
    'border-rose-700/25 bg-rose-500/[0.1] text-rose-800 dark:border-rose-400/25 dark:bg-rose-400/[0.12] dark:text-rose-300',
};

type RiskBadgeProps = {
  tier: RiskTier;
  score?: number;
  className?: string;
};

export function RiskBadge({ tier, score, className }: RiskBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex w-fit shrink-0 items-center gap-1.5 rounded-[5px] border px-2 py-1 text-[11px] font-medium leading-none',
        TIER_STYLES[tier],
        className,
      )}
    >
      <span aria-hidden='true' className='size-1.5 rounded-full bg-current' />
      <span>{RISK_TIER_LABELS[tier]}</span>
      {typeof score === 'number' && (
        <span className='border-l border-current/25 pl-1.5 font-semibold tabular-nums'>
          {score}
        </span>
      )}
    </span>
  );
}
