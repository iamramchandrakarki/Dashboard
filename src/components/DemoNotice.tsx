import { FlaskConicalIcon } from 'lucide-react';

export function DemoNotice() {
  return (
    <div
      role='note'
      aria-label='Demonstration data notice'
      className='flex items-start gap-2.5 rounded-lg border border-amber-600/20 bg-amber-500/[0.07] px-3.5 py-2.5 text-amber-950 dark:border-amber-400/20 dark:text-amber-100'
    >
      <FlaskConicalIcon className='mt-0.5 size-4 shrink-0 text-amber-700 dark:text-amber-300' />
      <p className='text-xs leading-5'>
        <span className='font-semibold'>Demonstration data.</span>{' '}
        Vendor ratings and assessment results are simulated for this interface.
        They are not real security assessments.
      </p>
    </div>
  );
}
