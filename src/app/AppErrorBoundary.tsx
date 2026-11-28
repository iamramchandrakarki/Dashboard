import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Logo } from '@/assets/Logo';

type AppErrorBoundaryState = {
  hasError: boolean;
};

export class AppErrorBoundary extends Component<
  { children: ReactNode },
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) {
      console.error('Unhandled application error', error, info.componentStack);
    }
  }

  render() {
    if (!this.state.hasError) return this.props.children;

    return (
      <main className='grid min-h-svh place-items-center bg-background px-6 py-12 text-foreground'>
        <div className='w-full max-w-md'>
          <Logo />
          <p className='mt-8 text-xs font-semibold uppercase tracking-[0.18em] text-muted-foreground'>
            Workspace error
          </p>
          <h1 className='mt-2 text-2xl font-semibold tracking-tight'>Something went wrong</h1>
          <p className='mt-3 text-sm leading-6 text-muted-foreground'>
            The workspace could not finish rendering. Your locally saved data has not
            been sent anywhere. Reload to try again, or return to the overview.
          </p>
          <div className='mt-6 flex flex-wrap gap-2'>
            <button
              type='button'
              onClick={() => window.location.reload()}
              className='inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 focus-visible:ring-2 focus-visible:ring-ring'
            >
              Reload workspace
            </button>
            <a
              href='/'
              className='inline-flex h-9 items-center rounded-md border bg-background px-4 text-sm font-medium hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring'
            >
              Return to overview
            </a>
          </div>
        </div>
      </main>
    );
  }
}
