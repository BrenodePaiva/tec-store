'use client';

import { useState } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { ChevronsUpDownIcon, Loader2Icon, LogOutIcon, StoreIcon } from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';
import { signOut } from '@/lib/auth-client';
import { getInitials } from '@/lib/utils';

import type { AdminUser } from '../../lib/types';

type NavUserProps = {
  user: AdminUser;
};

const NavUser = ({ user }: NavUserProps) => {
  const router = useRouter();
  const [isAuthPending, setIsAuthPending] = useState(false);

  const handleLogout = async () => {
    try {
      setIsAuthPending(true);
      await signOut();
      router.replace('/login');
      router.refresh();
    } finally {
      setIsAuthPending(false);
    }
  };

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="aria-expanded:bg-sidebar-accent aria-expanded:text-sidebar-accent-foreground"
              />
            }
          >
            <Avatar className="rounded-lg">
              {user.image && <AvatarImage src={user.image} alt={user.name} />}
              <AvatarFallback className="rounded-lg">{getInitials(user.name)}</AvatarFallback>
            </Avatar>

            <div className="grid flex-1 text-left text-sm leading-tight">
              <span className="truncate font-medium">{user.name}</span>
              <span className="text-sidebar-foreground/70 truncate text-xs">{user.email}</span>
            </div>

            <ChevronsUpDownIcon className="ml-auto" />
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" side="top" className="w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-foreground text-sm font-medium">
                {user.name}
                <span className="text-muted-foreground block text-xs font-normal">
                  {user.email}
                </span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            <DropdownMenuItem render={<Link href="/" />}>
              <StoreIcon />
              Ver loja
            </DropdownMenuItem>

            <DropdownMenuItem disabled={isAuthPending} onClick={handleLogout}>
              {isAuthPending ? <Loader2Icon className="animate-spin" /> : <LogOutIcon />}
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  );
};

export default NavUser;
