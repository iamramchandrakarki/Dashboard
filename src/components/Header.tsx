import { Link, useLocation } from 'react-router-dom';
import { ChevronRightIcon } from 'lucide-react';
import { Logo } from '@/assets/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { UserMenu } from '@/components/UserMenu';
import { SidebarTrigger } from '@/components/ui/sidebar';

const ROUTE_LABELS: Record<string, string> = {
  '/': 'Overview',
  '/vendors': 'Vendors',
  '/assessments': 'Assessments',
  '/reports': 'Reports',
  '/settings': 'Settings',
};

export function Header() {
  const { pathname } = useLocation();
  const normalized = pathname.replace(/\/+$/, '') || '/';
  const label = ROUTE_LABELS[normalized] ?? 'Page not found';

  return (
    <header className='sticky top-0 z-30 flex h-16 shrink-0 items-center gap-3 border-b bg-background/90 px-3 backdrop-blur-sm md:px-5'>
      <SidebarTrigger className='-ml-1 size-9 text-muted-foreground' />

      <Link
        to='/'
        className='flex items-center rounded-md focus-visible:ring-2 focus-visible:ring-ring md:hidden'
        aria-label='Vendor Risk Console home'
      >
        <Logo />
      </Link>

      <nav aria-label='Breadcrumb' className='hidden items-center gap-2 text-sm md:flex'>
        <span className='text-muted-foreground'>Workspace</span>
        <ChevronRightIcon className='size-3.5 text-muted-foreground/70' aria-hidden='true' />
        <span className='font-medium' aria-current='page'>
          {label}
        </span>
      </nav>

      <div className='ml-auto flex items-center gap-1.5'>
        <span className='hidden items-center gap-1.5 rounded-full border bg-card px-2.5 py-1 text-[11px] font-medium text-muted-foreground lg:inline-flex'>
          <span aria-hidden='true' className='size-1.5 rounded-full bg-amber-500' />
          Demo data
        </span>
        <ThemeToggle />
        <div className='md:hidden'>
          <UserMenu compact />
        </div>
      </div>
    </header>
  );
}
