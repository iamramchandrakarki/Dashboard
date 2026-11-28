import { ASSESSMENT_STATUS_LABELS, VENDOR_STATUS_LABELS } from '@/data/types';
import type { AssessmentStatus, VendorStatus } from '@/data/types';
import { cn } from '@/lib/utils';

const VENDOR_STYLES: Record<VendorStatus, string> = {
  active: 'border-emerald-600/20 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/20 dark:text-emerald-300',
  'under-review': 'border-amber-600/25 bg-amber-500/10 text-amber-700 dark:border-amber-400/25 dark:text-amber-300',
  inactive: 'border-border bg-muted text-muted-foreground',
};

const ASSESSMENT_STYLES: Record<AssessmentStatus, string> = {
  completed: 'border-emerald-600/20 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/20 dark:text-emerald-300',
  'follow-up': 'border-amber-600/25 bg-amber-500/10 text-amber-700 dark:border-amber-400/25 dark:text-amber-300',
  scheduled: 'border-sky-600/20 bg-sky-500/10 text-sky-700 dark:border-sky-400/20 dark:text-sky-300',
};

export function VendorStatusBadge({ status }: { status: VendorStatus }) {
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center rounded-md border px-2 py-1 text-[11px] font-medium leading-none',
        VENDOR_STYLES[status],
      )}
    >
      {VENDOR_STATUS_LABELS[status]}
    </span>
  );
}

export function AssessmentStatusBadge({ status }: { status: AssessmentStatus }) {
  return (
    <span
      className={cn(
        'inline-flex w-fit items-center rounded-md border px-2 py-1 text-[11px] font-medium leading-none',
        ASSESSMENT_STYLES[status],
      )}
    >
      {ASSESSMENT_STATUS_LABELS[status]}
    </span>
  );
}
