'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import {
  ChevronDownIcon,
  LayoutDashboardIcon,
  Loader2Icon,
  LogInIcon,
  LogOutIcon,
  PercentIcon,
  ShoppingBagIcon,
} from 'lucide-react';

import type { Category } from '@/generated/prisma/client';
import { cn, getInitials } from '@/lib/utils';

import { Avatar, AvatarFallback, AvatarImage } from './avatar';
import { Button } from './button';
import { ButtonLink } from './button-link';
import CategoryIcon from './category-icons';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './dropdown-menu';

type DesktopNavProps = {
  categories: Category[];
  isPending: boolean;
  user: { name: string; email: string; image?: string | null; role?: string | null } | undefined;
  isAuthPending: boolean;
  onLogin: () => void;
  onLogout: () => void;
};

const DesktopNav = ({
  categories,
  isPending,
  user,
  isAuthPending,
  onLogin,
  onLogout,
}: DesktopNavProps) => {
  const pathname = usePathname();
  const activeCategorySlug = pathname?.startsWith('/category/') ? pathname.split('/')[2] : null;

  return (
    <div className="hidden items-center gap-2 md:inline-flex">
      {isPending ? (
        <div className="bg-muted size-8 animate-pulse rounded-full" />
      ) : user ? (
        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="Abrir menu do usuário"
            className="focus-visible:ring-ring/50 rounded-full outline-none focus-visible:ring-3"
          >
            <Avatar>
              {user.image && <AvatarImage src={user.image} alt={user.name} />}
              <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-48">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-foreground text-sm font-medium">
                {user.name}
                <span className="text-muted-foreground block text-xs font-normal">
                  {user.email}
                </span>
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem render={<Link href="/orders" />}>
              <ShoppingBagIcon />
              Meus pedidos
            </DropdownMenuItem>

            {user.role === 'admin' && (
              <DropdownMenuItem render={<Link href="/dashboard" />}>
                <LayoutDashboardIcon />
                Painel
              </DropdownMenuItem>
            )}

            <DropdownMenuItem disabled={isAuthPending} onClick={onLogout}>
              {isAuthPending ? <Loader2Icon className="animate-spin" /> : <LogOutIcon />}
              Sair
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : (
        <Button variant="outline" disabled={isAuthPending} onClick={onLogin}>
          {isAuthPending ? (
            <Loader2Icon size={16} className="animate-spin" />
          ) : (
            <LogInIcon size={16} />
          )}
          Fazer login
        </Button>
      )}

      <ButtonLink href="/offers" variant="outline">
        <PercentIcon size={16} />
        Ofertas
      </ButtonLink>

      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button variant="outline" aria-label="Abrir menu de categorias">
              <ChevronDownIcon size={16} />
              Categorias
            </Button>
          }
        />
        <DropdownMenuContent align="start" className="w-auto min-w-44">
          {categories.map((category) => {
            const isActive = category.slug === activeCategorySlug;
            return (
              <DropdownMenuItem
                key={category.id}
                className={cn('cursor-pointer', isActive && 'bg-muted text-foreground')}
                aria-current={isActive ? 'page' : undefined}
                render={<Link href={`/category/${category.slug}`} />}
              >
                <CategoryIcon slug={category.slug} />
                {category.name}
              </DropdownMenuItem>
            );
          })}
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
};

export default DesktopNav;
