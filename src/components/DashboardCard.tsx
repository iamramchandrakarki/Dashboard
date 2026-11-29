import type { ReactNode } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
} from '@/components/ui/card';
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
    <Card className={cn('gap-0 overflow-hidden py-0', className)}>
      <CardHeader className='flex flex-row items-start justify-between gap-4 border-b px-5 py-3.5 [.border-b]:pb-3.5'>
        <div className='min-w-0 space-y-0.5'>
          <h2 className='text-[13px] font-semibold tracking-[-0.01em] text-foreground'>
            {title}
          </h2>
          {description && (
            <CardDescription className='text-xs leading-4'>
              {description}
            </CardDescription>
          )}
        </div>
        {action && <div className='shrink-0'>{action}</div>}
      </CardHeader>
      <CardContent className={cn('flex-1 p-5', contentClassName)}>
        {children}
      </CardContent>
      {footer && (
        <CardFooter className='border-t bg-muted/20 px-5 py-2.5 [.border-t]:pt-2.5'>
          {footer}
        </CardFooter>
      )}
    </Card>
  );
}
