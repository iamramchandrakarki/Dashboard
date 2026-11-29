import { ASSESSMENT_STATUS_LABELS, VENDOR_STATUS_LABELS } from '@/data/types';
import type { AssessmentStatus, VendorStatus } from '@/data/types';
import { cn } from '@/lib/utils';

const VENDOR_STYLES: Record<VendorStatus, string> = {
  active:
    'border-emerald-700/20 bg-emerald-600/[0.08] text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-400/[0.1] dark:text-emerald-300',
  'under-review':
    'border-amber-700/25 bg-amber-500/[0.1] text-amber-800 dark:border-amber-400/25 dark:bg-amber-400/[0.1] dark:text-amber-300',
  inactive: 'border-border bg-muted/80 text-muted-foreground',
};

const ASSESSMENT_STYLES: Record<AssessmentStatus, string> = {
  completed:
    'border-emerald-700/20 bg-emerald-600/[0.08] text-emerald-800 dark:border-emerald-400/25 dark:bg-emerald-400/[0.1] dark:text-emerald-300',
  'follow-up':
    'border-amber-700/25 bg-amber-500/[0.1] text-amber-800 dark:border-amber-400/25 dark:bg-amber-400/[0.1] dark:text-amber-300',
  scheduled:
    'border-sky-700/20 bg-sky-600/[0.08] text-sky-800 dark:border-sky-400/25 dark:bg-sky-400/[0.1] dark:text-sky-300',
};

export function VendorStatusBadge({ status }: { status: VendorStatus }) {
  return (
    <span
      className={cn(
        'inline-flex w-fit shrink-0 items-center rounded-[5px] border px-2 py-1 text-[11px] font-medium leading-none',
        VENDOR_STYLES[status],
      )}
    >
      {VENDOR_STATUS_LABELS[status]}
    </span>
  );
}

export function AssessmentStatusBadge({
  status,
}: {
  status: AssessmentStatus;
}) {
  return (
    <span
      className={cn(
        'inline-flex w-fit shrink-0 items-center rounded-[5px] border px-2 py-1 text-[11px] font-medium leading-none',
        ASSESSMENT_STYLES[status],
      )}
    >
      {ASSESSMENT_STATUS_LABELS[status]}
    </span>
  );
}
