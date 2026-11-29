import { Link, useLocation } from 'react-router-dom';
import { ChevronRightIcon } from 'lucide-react';
import { Logo } from '@/assets/Logo';
import { ThemeToggle } from '@/components/ThemeToggle';
import { UserMenu } from '@/components/UserMenu';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { useAppStore } from '@/store/app-context';

const ROUTE_LABELS: Record<string, string> = {
  '/': 'Overview',
  '/vendors': 'Vendors',
  '/assessments': 'Assessments',
  '/reports': 'Reports',
  '/settings': 'Settings',
};

export function Header() {
  const { pathname } = useLocation();
  const { state } = useAppStore();
  const normalized = pathname.replace(/\/+$/, '') || '/';
  const vendorId = normalized.match(/^\/vendors\/([^/]+)$/)?.[1];
  const vendor = vendorId
    ? state.vendors.find((item) => item.id === vendorId)
    : undefined;
  const label = ROUTE_LABELS[normalized] ?? 'Page not found';
  const detailLabel = vendor?.name ?? 'Vendor not found';

  return (
    <header className='sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2.5 border-b bg-background/85 px-3 backdrop-blur-md md:px-6'>
      <SidebarTrigger className='-ml-1 size-8 text-muted-foreground hover:text-foreground' />

      <Link
        to='/'
        className='flex items-center rounded-md focus-visible:ring-2 focus-visible:ring-ring md:hidden'
        aria-label='Vendor Risk Console home'
      >
        <Logo />
      </Link>

      <div aria-hidden='true' className='hidden h-4 w-px bg-border md:block' />

      <nav
        aria-label='Breadcrumb'
        className='hidden items-center gap-1.5 text-[13px] md:flex'
      >
        <span className='text-muted-foreground'>Workspace</span>
        <ChevronRightIcon
          className='size-3.5 text-muted-foreground/60'
          aria-hidden='true'
        />
        {vendorId ? (
          <>
            <Link
              to='/vendors'
              className='rounded-sm text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring'
            >
              Vendors
            </Link>
            <ChevronRightIcon
              className='size-3.5 text-muted-foreground/60'
              aria-hidden='true'
            />
            <span
              className='max-w-[20rem] truncate font-medium text-foreground'
              aria-current='page'
            >
              {detailLabel}
            </span>
          </>
        ) : (
          <span className='font-medium text-foreground' aria-current='page'>
            {label}
          </span>
        )}
      </nav>

      <div className='ml-auto flex items-center gap-1'>
        <ThemeToggle />
        <div className='md:hidden'>
          <UserMenu compact />
        </div>
      </div>
    </header>
  );
}
