import { cn } from '@/lib/utils';

type LogoProps = {
  compact?: boolean;
  className?: string;
};

export function Logo({ compact = false, className }: LogoProps) {
  return (
    <span className={cn('flex min-w-0 items-center gap-2.5', className)}>
      <span
        aria-hidden='true'
        className='grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm'
      >
        <svg
          viewBox='0 0 24 24'
          fill='none'
          stroke='currentColor'
          strokeWidth='1.8'
          strokeLinecap='round'
          strokeLinejoin='round'
          className='size-[18px]'
        >
          <path d='M12 3 4.75 5.9v5.2c0 4.4 2.95 7.7 7.25 9.8 4.3-2.1 7.25-5.4 7.25-9.8V5.9L12 3Z' />
          <path d='m8.7 11.9 2.2 2.2 4.4-4.8' />
        </svg>
      </span>

      {!compact && (
        <span className='flex min-w-0 flex-col leading-none'>
          <span className='truncate text-[13px] font-semibold tracking-tight'>Vendor Risk</span>{' '}
          <span className='mt-1 text-[9px] font-medium uppercase tracking-[0.2em] text-muted-foreground'>
            Console
          </span>
        </span>
      )}
    </span>
  );
}
