import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type PageProps = {
  children: ReactNode;
  className?: string;
};

export function Page({ children, className }: PageProps) {
  return (
    <div className={cn('mx-auto w-full max-w-[1440px] px-4 py-6 md:px-8 md:py-8', className)}>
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

export function PageHeader({ title, description, eyebrow, actions }: PageHeaderProps) {
  return (
    <div className='flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between'>
      <div className='max-w-2xl'>
        {eyebrow && (
          <p className='mb-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground'>
            {eyebrow}
          </p>
        )}
        <h1 className='text-2xl font-semibold tracking-tight md:text-[28px]'>{title}</h1>
        {description && (
          <p className='mt-2 text-sm leading-6 text-muted-foreground'>{description}</p>
        )}
      </div>
      {actions && <div className='flex flex-wrap items-center gap-2'>{actions}</div>}
    </div>
  );
}
