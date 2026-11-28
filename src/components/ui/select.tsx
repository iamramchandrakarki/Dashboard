import * as React from 'react';
import { ChevronDownIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

type SelectProps = React.ComponentProps<'select'> & {
  wrapperClassName?: string;
  compact?: boolean;
};

export function Select({
  className,
  wrapperClassName,
  compact = false,
  ...props
}: SelectProps) {
  return (
    <div className={cn('relative w-full', wrapperClassName)}>
      <select
        data-slot='select'
        className={cn(
          'border-input bg-card text-foreground w-full appearance-none rounded-md border pr-8 shadow-xs outline-none transition-[border-color,box-shadow,background-color] duration-150',
          'hover:border-foreground/25 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/25',
          'aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/35',
          'disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/25',
          compact ? 'h-8 pl-2.5 text-xs' : 'h-9 pl-3 text-[13px]',
          className,
        )}
        {...props}
      />
      <ChevronDownIcon
        aria-hidden='true'
        className={cn(
          'pointer-events-none absolute top-1/2 -translate-y-1/2 text-muted-foreground',
          compact ? 'right-2 size-3.5' : 'right-2.5 size-4',
        )}
      />
    </div>
  );
}
