import * as React from 'react';
import { cn } from '@/lib/utils';

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot='textarea'
      className={cn(
        'border-input bg-card placeholder:text-muted-foreground/80 hover:border-foreground/25 focus-visible:border-ring focus-visible:ring-ring/25 aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:bg-input/25 flex min-h-20 w-full rounded-md border px-3 py-2 text-base shadow-xs outline-none transition-[border-color,box-shadow,background-color] duration-150 focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 md:text-[13px] dark:aria-invalid:ring-destructive/35',
        className,
      )}
      {...props}
    />
  );
}

export { Textarea };
