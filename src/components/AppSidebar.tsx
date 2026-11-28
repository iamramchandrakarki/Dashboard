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
    url === '/' ? pathname === '/' : pathname === url || pathname.startsWith(`${url}/`);

  return (
    <Sidebar variant='sidebar' collapsible='icon'>
      <SidebarHeader className='h-16 flex-row items-center justify-between border-b px-3 py-0 group-data-[collapsible=icon]:px-2'>
        <Link
          to='/'
          onClick={closeMobile}
          className='flex min-w-0 items-center rounded-md outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring'
          aria-label='Vendor Risk Console home'
        >
          <Logo compact={!isMobile && state === 'collapsed'} />
        </Link>

        {isMobile && (
          <button
            type='button'
            onClick={() => setOpenMobile(false)}
            className='-mr-1 rounded-md p-1.5 text-muted-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:ring-2 focus-visible:ring-sidebar-ring'
            aria-label='Close navigation'
          >
            <XIcon className='size-4' />
          </button>
        )}
      </SidebarHeader>

      <SidebarContent className='px-2 py-3'>
        <SidebarGroup className='p-0'>
          <SidebarGroupLabel className='px-2.5 text-[10px] font-semibold uppercase tracking-[0.16em]'>
            Monitor
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className='gap-1'>
              {PRIMARY_NAV.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    tooltip={item.title}
                    className='h-10 gap-2.5 px-2.5'
                  >
                    <NavLink to={item.url} end={item.url === '/'} onClick={closeMobile}>
                      <item.Icon />
                      <span>{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <SidebarGroup className='mt-auto p-0'>
          <SidebarGroupLabel className='px-2.5 text-[10px] font-semibold uppercase tracking-[0.16em]'>
            Workspace
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className='gap-1'>
              {SECONDARY_NAV.map((item) => (
                <SidebarMenuItem key={item.url}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    tooltip={item.title}
                    className='h-10 gap-2.5 px-2.5'
                  >
                    <NavLink to={item.url} onClick={closeMobile}>
                      <item.Icon />
                      <span>{item.title}</span>
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className='border-t p-2'>
        <SidebarMenu>
          <SidebarMenuItem>
            <UserMenu onNavigate={closeMobile} />
          </SidebarMenuItem>
        </SidebarMenu>
        <p className='px-2 pb-1 pt-1 text-[10px] text-muted-foreground group-data-[collapsible=icon]:hidden'>
          Local demo · v0.1
        </p>
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
}
