import { Link } from 'react-router-dom';
import { ChevronsUpDownIcon, FileTextIcon, SettingsIcon } from 'lucide-react';
import { APP_USER } from '@/constants';
import { initials } from '@/lib/format';
import { UserAvatar } from '@/components/UserAvatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type UserMenuProps = {
  compact?: boolean;
  onNavigate?: () => void;
};

export function UserMenu({ compact = false, onNavigate }: UserMenuProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant='ghost'
          className='h-auto w-full justify-start gap-2.5 rounded-md px-1.5 py-1.5 text-left group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0'
          aria-label={`Open workspace menu for ${initials(APP_USER.name)} ${APP_USER.name} ${APP_USER.role}`}
        >
          <UserAvatar name={APP_USER.name} />{' '}
          {!compact && (
            <span className='grid min-w-0 flex-1 leading-tight group-data-[collapsible=icon]:hidden'>
              <span className='truncate text-xs font-medium text-foreground'>
                {APP_USER.name}
              </span>{' '}
              <span className='truncate text-[11px] text-muted-foreground'>
                {APP_USER.role}
              </span>
            </span>
          )}
          {!compact && (
            <ChevronsUpDownIcon className='size-3.5 shrink-0 text-muted-foreground group-data-[collapsible=icon]:hidden' />
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent side='right' align='end' className='w-60'>
        <DropdownMenuLabel className='font-normal'>
          <span className='block text-[11px] text-muted-foreground'>
            Workspace profile
          </span>
          <span className='mt-0.5 block text-[13px] font-medium text-foreground'>
            {APP_USER.name}
          </span>
          <span className='block truncate text-xs text-muted-foreground'>
            {APP_USER.email}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className='text-[13px]'>
          <Link to='/settings' onClick={onNavigate}>
            <SettingsIcon className='size-3.5' />
            <span>Workspace settings</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild className='text-[13px]'>
          <Link to='/reports' onClick={onNavigate}>
            <FileTextIcon className='size-3.5' />
            <span>View reports</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className='text-[11px] font-normal leading-4 text-muted-foreground'>
          Demonstration workspace. Account switching is not enabled.
        </DropdownMenuLabel>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
