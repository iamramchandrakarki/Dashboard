import type { ReactNode } from 'react';
import { Card, CardContent, CardDescription, CardFooter, CardHeader } from '@/components/ui/card';
import { cn } from '@/lib/utils';

type DashboardCardProps = {
  title: string;
  description?: string;
  action?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
  contentClassName?: string;
};

export function DashboardCard({
  title,
  description,
  action,
  footer,
  children,
  className,
  contentClassName,
}: DashboardCardProps) {
  return (
    <Card className={cn('gap-0 overflow-hidden py-0 shadow-xs', className)}>
      <CardHeader className='flex flex-row items-start justify-between gap-4 border-b px-5 py-4'>
        <div className='min-w-0 space-y-1'>
          <h2 className='text-sm font-semibold tracking-tight'>{title}</h2>
          {description && <CardDescription className='text-xs'>{description}</CardDescription>}
        </div>
        {action && <div className='shrink-0'>{action}</div>}
      </CardHeader>
      <CardContent className={cn('flex-1 p-5', contentClassName)}>{children}</CardContent>
      {footer && <CardFooter className='border-t px-5 py-3'>{footer}</CardFooter>}
    </Card>
  );
}
