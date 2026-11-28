import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type PageProps = {
  children: ReactNode;
  className?: string;
};

export function Page({ children, className }: PageProps) {
  return (
    <div
      className={cn(
        'mx-auto w-full max-w-[1400px] px-4 py-5 md:px-8 md:py-6',
        className,
      )}
    >
      {children}
    </div>
  );
}

type PageHeaderProps = {
  title: string;
  description?: string;
  eyebrow?: string;
  actions?: ReactNode;
};

export function PageHeader({
  title,
  description,
  eyebrow,
  actions,
}: PageHeaderProps) {
  return (
    <div className='flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between'>
      <div className='max-w-2xl'>
        {eyebrow && (
          <p className='mb-1 text-xs font-medium text-muted-foreground'>
            {eyebrow}
          </p>
        )}
        <h1 className='text-[22px] font-semibold tracking-[-0.02em] text-foreground md:text-[25px]'>
          {title}
        </h1>
        {description && (
          <p className='mt-1 text-[13px] leading-5 text-muted-foreground'>
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className='flex flex-wrap items-center gap-2'>{actions}</div>
      )}
    </div>
  );
}
