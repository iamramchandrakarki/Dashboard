import { Suspense, useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { AppSidebar } from '@/components/AppSidebar';
import { useAppStore } from '@/store/app-context';
import { DemoNotice } from '@/components/DemoNotice';
import { Header } from '@/components/Header';
import { StorageNotice } from '@/components/StorageNotice';
import { SidebarInset, SidebarProvider } from '@/components/ui/sidebar';

const PAGE_TITLES: Record<string, string> = {
  '/': 'Security overview',
  '/vendors': 'Vendors',
  '/assessments': 'Assessments',
  '/reports': 'Reports',
  '/settings': 'Settings',
};

function RouteLoading() {
  return (
    <div className='space-y-6' role='status' aria-busy='true' aria-label='Loading page'>
      <div className='h-8 w-52 animate-pulse rounded-md bg-muted' />
      <div className='h-4 w-full max-w-xl animate-pulse rounded bg-muted' />
      <div className='grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border xl:grid-cols-4'>
        {Array.from({ length: 4 }, (_, index) => (
          <div key={index} className='h-28 bg-card p-5'>
            <div className='h-3 w-24 animate-pulse rounded bg-muted' />
            <div className='mt-4 h-7 w-16 animate-pulse rounded bg-muted' />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AppLayout() {
  const { pathname } = useLocation();
  const { state } = useAppStore();
  const mainRef = useRef<HTMLElement>(null);
  const isInitialRoute = useRef(true);

  useEffect(() => {
    document.documentElement.dataset.density = state.preferences.density;
  }, [state.preferences.density]);

  useEffect(() => {
    const normalized = pathname.replace(/\/+$/, '') || '/';
    const vendorId = normalized.match(/^\/vendors\/([^/]+)$/)?.[1];
    const vendor = vendorId
      ? state.vendors.find((item) => item.id === vendorId)
      : undefined;
    const pageTitle = vendor
      ? vendor.name
      : vendorId
        ? 'Vendor not found'
        : PAGE_TITLES[normalized] ?? 'Page not found';
    document.title = `${pageTitle} · Vendor Risk Console`;
    window.scrollTo(0, 0);

    if (isInitialRoute.current) {
      isInitialRoute.current = false;
      return;
    }

    mainRef.current?.focus({ preventScroll: true });
  }, [pathname, state.vendors]);

  return (
    <SidebarProvider defaultOpen>
      <a
        href='#main-content'
        className='sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:text-sm focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-ring'
      >
        Skip to content
      </a>

      <AppSidebar />

      <SidebarInset className='min-w-0'>
        <Header />
        <main
          id='main-content'
          ref={mainRef}
          tabIndex={-1}
          className='min-w-0 flex-1 outline-none'
        >
          <div className='mx-auto w-full max-w-[1440px] px-4 py-6 md:px-8 md:py-8'>
            <div className='mb-5 space-y-3'>
              <DemoNotice />
              <StorageNotice />
            </div>
            <Suspense fallback={<RouteLoading />}>
              <Outlet />
            </Suspense>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
