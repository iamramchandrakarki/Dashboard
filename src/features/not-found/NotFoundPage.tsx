import { CompassIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';

export default function NotFoundPage() {
  return (
    <div className='flex min-h-[54vh] flex-col items-center justify-center py-12 text-center'>
      <div className='vrc-surface max-w-md rounded-lg border bg-card px-8 py-10'>
        <span
          aria-hidden='true'
          className='mx-auto grid size-10 place-items-center rounded-md border bg-muted/50 text-muted-foreground'
        >
          <CompassIcon className='size-5' />
        </span>
        <p className='mt-4 font-mono text-xs text-muted-foreground'>404</p>
        <h1 className='mt-1.5 text-xl font-semibold tracking-tight text-foreground'>
          Page not found
        </h1>
        <p className='mt-2 text-xs leading-5 text-muted-foreground'>
          The page you requested does not exist in this workspace. Check the
          address or return to the security overview.
        </p>
        <div className='mt-6 flex flex-wrap justify-center gap-2'>
          <Button asChild size='sm'>
            <Link to='/'>Back to overview</Link>
          </Button>
          <Button asChild variant='outline' size='sm'>
            <Link to='/vendors'>Browse vendors</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
