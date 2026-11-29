import { InfoIcon } from 'lucide-react';

export function DemoNotice() {
  return (
    <div
      role='note'
      aria-label='Demonstration data notice'
      className='flex items-start gap-2.5 rounded-md border border-border/80 border-l-2 border-l-primary/60 bg-card/70 px-3 py-2 text-muted-foreground sm:items-center'
    >
      <InfoIcon
        aria-hidden='true'
        className='mt-0.5 size-3.5 shrink-0 text-primary sm:mt-0'
      />
      <p className='text-xs leading-5'>
        <span className='font-medium text-foreground'>Demonstration data.</span>{' '}
        Vendor ratings and assessment results are simulated for this interface.
        They are not real security assessments.
      </p>
    </div>
  );
}
