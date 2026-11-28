import { RISK_TIER_LABELS, type RiskTier } from '@/lib/risk';
import { cn } from '@/lib/utils';

const TIER_STYLES: Record<RiskTier, string> = {
  low: 'border-emerald-600/20 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/20 dark:text-emerald-300',
  medium: 'border-amber-600/25 bg-amber-500/10 text-amber-700 dark:border-amber-400/25 dark:text-amber-300',
  high: 'border-orange-600/25 bg-orange-500/10 text-orange-700 dark:border-orange-400/25 dark:text-orange-300',
  critical: 'border-rose-600/25 bg-rose-500/10 text-rose-700 dark:border-rose-400/25 dark:text-rose-300',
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
        'inline-flex w-fit items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-medium leading-none',
        TIER_STYLES[tier],
        className,
      )}
    >
      <span aria-hidden='true' className='size-1.5 rounded-full bg-current' />
      <span>{RISK_TIER_LABELS[tier]}</span>
      {typeof score === 'number' && (
        <span className='border-l border-current/20 pl-1.5 tabular-nums opacity-80'>{score}</span>
      )}
    </span>
  );
}
