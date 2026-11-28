import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function NotFoundPage() {
  return (
    <div className='flex min-h-[58vh] flex-col items-center justify-center py-12 text-center'>
      <p className='text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground'>
        Error 404
      </p>
      <h1 className='mt-3 text-3xl font-semibold tracking-tight'>Page not found</h1>
      <p className='mt-3 max-w-md text-sm leading-6 text-muted-foreground'>
        The page you requested does not exist in this workspace. Check the address or return
        to the security overview.
      </p>
      <div className='mt-6 flex flex-wrap justify-center gap-2'>
        <Button asChild>
          <Link to='/'>Back to overview</Link>
        </Button>
        <Button asChild variant='outline'>
          <Link to='/vendors'>Browse vendors</Link>
        </Button>
      </div>
    </div>
  );
}
