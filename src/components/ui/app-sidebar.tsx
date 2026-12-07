'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import {
  LayoutDashboardIcon,
  LayoutListIcon,
  PackageIcon,
  ShoppingBagIcon,
  StarIcon,
  StoreIcon,
  type LucideIcon,
} from 'lucide-react';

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
  useSidebar,
} from '@/components/ui/sidebar';

import type { AdminUser } from '../../lib/types';

import NavUser from './nav-user';

type NavItem = {
  title: string;
  href: string;
  icon: LucideIcon;
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

const navGroups: NavGroup[] = [
  {
    label: 'Geral',
    items: [{ title: 'Dashboard', href: '/dashboard', icon: LayoutDashboardIcon }],
  },
  {
    label: 'Loja',
    items: [
      { title: 'Produtos', href: '/dashboard/products', icon: PackageIcon },
      { title: 'Categorias', href: '/dashboard/categories', icon: LayoutListIcon },
      { title: 'Pedidos', href: '/dashboard/orders', icon: ShoppingBagIcon },
      { title: 'Avaliações', href: '/dashboard/reviews', icon: StarIcon },
    ],
  },
];

const isItemActive = (pathname: string, href: string) =>
  href === '/dashboard'
    ? pathname === '/dashboard'
    : pathname === href || pathname.startsWith(`${href}/`);

const AppSidebar = ({ user }: { user: AdminUser }) => {
  const pathname = usePathname();
  const { isMobile, setOpenMobile } = useSidebar();

  const closeMobileSidebar = () => {
    if (isMobile) setOpenMobile(false);
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              size="lg"
              tooltip="FSW Store Admin"
              render={<Link href="/dashboard" />}
              onClick={closeMobileSidebar}
            >
              <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                <StoreIcon className="size-4" />
              </div>

              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">FSW Store</span>
                <span className="text-sidebar-foreground/70 truncate text-xs">
                  Painel administrativo
                </span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        {navGroups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>

            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => {
                  const Icon = item.icon;

                  return (
                    <SidebarMenuItem key={item.href}>
                      <SidebarMenuButton
                        isActive={isItemActive(pathname, item.href)}
                        tooltip={item.title}
                        render={<Link href={item.href} />}
                        onClick={closeMobileSidebar}
                        className="data-active:bg-primary data-active:hover:bg-primary"
                      >
                        <Icon />
                        <span>{item.title}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>

      <SidebarRail />
    </Sidebar>
  );
};

export default AppSidebar;
