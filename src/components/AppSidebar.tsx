import { useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { XIcon } from 'lucide-react';
import { Logo } from '@/assets/Logo';
import { UserMenu } from '@/components/UserMenu';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from '@/components/ui/sidebar';
import { useSidebar } from '@/components/ui/sidebar-context';
import { PRIMARY_NAV, SECONDARY_NAV } from '@/constants';

const NAV_BUTTON_CLASS =
  'relative h-9 gap-2.5 rounded-md px-2.5 text-[13px] font-medium text-sidebar-foreground/80 transition-[background-color,color] duration-150 hover:bg-sidebar-accent/70 hover:text-sidebar-accent-foreground data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground data-[active=true]:font-semibold data-[active=true]:[&>svg]:text-primary before:absolute before:left-0 before:top-2 before:bottom-2 before:w-[2.5px] before:rounded-full before:bg-primary before:opacity-0 before:transition-opacity before:duration-150 data-[active=true]:before:opacity-100 group-data-[collapsible=icon]:before:hidden';

export function AppSidebar() {
  const { pathname } = useLocation();
  const { isMobile, state, setOpenMobile } = useSidebar();

  useEffect(() => {
    if (isMobile) setOpenMobile(false);
  }, [pathname, isMobile, setOpenMobile]);

  const closeMobile = () => {
    if (isMobile) setOpenMobile(false);
  };

  const isActive = (url: string) =>
    url === '/'
      ? pathname === '/'
      : pathname === url || pathname.startsWith(`${url}/`);

  return (
    <Sidebar variant='sidebar' collapsible='icon'>
      <SidebarHeader className='h-14 flex-row items-center justify-between border-b border-sidebar-border px-3 py-0 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-2'>
        <Link
          to='/'
          onClick={closeMobile}
          className='flex min-w-0 items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring'
          aria-label='Vendor Risk Console'
        >
          <Logo compact={!isMobile && state === 'collapsed'} />
        </Link>

        {isMobile && (
          <button
            type='button'
            onClick={() => setOpenMobile(false)}
            className='-mr-1 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring'
            aria-label='Close navigation'
          >
            <XIcon className='size-4' />
          </button>
        )}
      </SidebarHeader>

      <SidebarContent className='px-2 py-3'>
        <SidebarGroup className='p-0'>
          <SidebarGroupLabel className='h-7 px-2.5 text-[11px] font-medium text-muted-foreground'>
            Monitor
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className='gap-0.5'>
              {PRIMARY_NAV.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    tooltip={item.title}
                    className={NAV_BUTTON_CLASS}
                  >
                    <NavLink
                      to={item.url}
                      end={item.url === '/'}
                      onClick={closeMobile}
                    >
                      <item.Icon className='size-4' />
                      <span>{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className='mt-auto p-0'>
          <SidebarGroupLabel className='h-7 px-2.5 text-[11px] font-medium text-muted-foreground'>
            Workspace
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className='gap-0.5'>
              {SECONDARY_NAV.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    tooltip={item.title}
                    className={NAV_BUTTON_CLASS}
                  >
                    <NavLink to={item.url} onClick={closeMobile}>
                      <item.Icon className='size-4' />
                      <span>{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className='border-t border-sidebar-border p-2'>
        <SidebarMenu>
          <SidebarMenuItem>
            <UserMenu onNavigate={closeMobile} />
          </SidebarMenuItem>
        </SidebarMenu>
        <p className='px-2 pb-0.5 pt-1 text-[10px] tabular-nums text-muted-foreground/85 group-data-[collapsible=icon]:hidden'>
          Local workspace · v0.1
        </p>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
