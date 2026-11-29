import { CheckCircle2Icon, XIcon } from 'lucide-react';

type FeedbackBannerProps = {
  message: string;
  dismissLabel: string;
  onDismiss: () => void;
};

export function FeedbackBanner({
  message,
  dismissLabel,
  onDismiss,
}: FeedbackBannerProps) {
  return (
    <div
      role='status'
      className='vrc-fade-in flex items-start gap-2.5 rounded-lg border border-emerald-600/25 bg-emerald-500/[0.08] px-3.5 py-2.5 text-emerald-950 dark:border-emerald-400/25 dark:bg-emerald-400/[0.08] dark:text-emerald-100'
    >
      <CheckCircle2Icon
        aria-hidden='true'
        className='mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400'
      />
      <p className='flex-1 text-xs font-medium leading-5'>{message}</p>
      <button
        type='button'
        onClick={onDismiss}
        className='rounded-sm p-0.5 text-emerald-800 transition-colors hover:bg-emerald-500/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600/40 dark:text-emerald-200'
        aria-label={dismissLabel}
      >
        <XIcon className='size-3.5' />
      </button>
    </div>
  );
}
