'use client';

import { useState } from 'react';

import { usePathname } from 'next/navigation';

import {
  HomeIcon,
  LayoutDashboardIcon,
  Loader2Icon,
  LogInIcon,
  LogOutIcon,
  MenuIcon,
  PercentIcon,
  ShoppingBagIcon,
} from 'lucide-react';

import type { Category } from '@/generated/prisma/client';
import { CategoryIcon } from '@/lib/category-icons';
import { cn, getInitials } from '@/lib/utils';

import { Avatar, AvatarFallback, AvatarImage } from './avatar';
import { Button } from './button';
import { ButtonLink } from './button-link';
import { ScrollArea } from './scroll-area';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from './sheet';

type MobileMenuProps = {
  categories: Category[];
  isPending: boolean;
  user: { name: string; email: string; image?: string | null; role?: string | null } | undefined;
  isAuthPending: boolean;
  onLogin: () => void;
  onLogout: () => void;
};

const MobileMenu = ({
  categories,
  isPending,
  user,
  isAuthPending,
  onLogin,
  onLogout,
}: MobileMenuProps) => {
  const [isOpen, setIsOpen] = useState(false);

  const close = () => setIsOpen(false);

  const pathname = usePathname();
  const activeCategorySlug = pathname?.startsWith('/category/') ? pathname.split('/')[2] : null;

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger
        render={
          <Button
            size="icon"
            variant="outline"
            aria-label="Abrir menu de navegação"
            className="md:hidden"
          />
        }
      >
        <MenuIcon />
      </SheetTrigger>
      <SheetContent side="left" className="w-80 max-w-[85vw] px-4 py-5">
        <SheetHeader className="pb-0">
          <SheetTitle className="text-lg font-semibold">
            <span className="text-primary">FSW </span>Store
          </SheetTitle>
          <SheetDescription>Navegue pela loja</SheetDescription>
        </SheetHeader>

        <ScrollArea className="min-h-0 flex-1">
          <nav className="mt-2 flex flex-col gap-2">
            {isPending ? (
              <div className="bg-muted h-11 w-full animate-pulse rounded-lg" />
            ) : user ? (
              <>
                <div className="flex items-center gap-3 rounded-lg px-1 py-1">
                  <Avatar>
                    {user.image && <AvatarImage src={user.image} alt={user.name} />}
                    <AvatarFallback>{getInitials(user.name)}</AvatarFallback>
                  </Avatar>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{user.name}</p>
                    <p className="text-muted-foreground truncate text-xs">{user.email}</p>
                  </div>
                </div>

                <Button
                  variant="outline"
                  className="h-11 w-full justify-start"
                  disabled={isAuthPending}
                  onClick={onLogout}
                >
                  {isAuthPending ? (
                    <Loader2Icon size={16} className="animate-spin" />
                  ) : (
                    <LogOutIcon size={16} />
                  )}
                  Sair
                </Button>
              </>
            ) : (
              <Button
                variant="outline"
                className="h-11 w-full justify-start"
                disabled={isAuthPending}
                onClick={onLogin}
              >
                {isAuthPending ? (
                  <Loader2Icon size={16} className="animate-spin" />
                ) : (
                  <LogInIcon size={16} />
                )}
                Fazer login
              </Button>
            )}

            <ButtonLink
              href="/"
              variant="outline"
              className="h-11 w-full justify-start"
              onClick={close}
            >
              <HomeIcon size={16} />
              Início
            </ButtonLink>

            <ButtonLink
              href="/offers"
              variant="outline"
              className="h-11 w-full justify-start"
              onClick={close}
            >
              <PercentIcon size={16} />
              Ofertas
            </ButtonLink>

            {user && (
              <ButtonLink
                href="/orders"
                variant="outline"
                className="h-11 w-full justify-start"
                onClick={close}
              >
                <ShoppingBagIcon size={16} />
                Meus pedidos
              </ButtonLink>
            )}

            {user?.role === 'admin' && (
              <ButtonLink
                href="/dashboard"
                variant="outline"
                className="h-11 w-full justify-start"
                onClick={close}
              >
                <LayoutDashboardIcon size={16} />
                Painel
              </ButtonLink>
            )}

            {categories.map((category) => {
              const isActive = category.slug === activeCategorySlug;
              return (
                <ButtonLink
                  key={category.id}
                  href={`/category/${category.slug}`}
                  variant="outline"
                  className={cn(
                    'h-11 w-full justify-start',
                    isActive && 'bg-muted text-foreground border-primary border',
                  )}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={close}
                >
                  <CategoryIcon slug={category.slug} />
                  {category.name}
                </ButtonLink>
              );
            })}
          </nav>
        </ScrollArea>
      </SheetContent>
    </Sheet>
  );
};

export default MobileMenu;
