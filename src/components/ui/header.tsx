'use client';
import { useState } from 'react';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import {
  ChevronDownIcon,
  HomeIcon,
  Loader2Icon,
  LogInIcon,
  LogOutIcon,
  MenuIcon,
  PercentIcon,
} from 'lucide-react';

import CartSheet from '@/components/cart/cart-sheet';
import type { Category } from '@/generated/prisma/client';
import { useSession, signIn, signOut } from '@/lib/auth-client';
import { CategoryIcon } from '@/lib/category-icons';
import { cn } from '@/lib/utils';

import { Avatar, AvatarFallback, AvatarImage } from './avatar';
import { Button } from './button';
import { ButtonLink } from './button-link';
import { Card } from './card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './dropdown-menu';
import { ScrollArea } from './scroll-area';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from './sheet';

const getInitials = (name: string) =>
  name
    .split(' ')
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase();

type HeaderProps = {
  categories: Category[];
};

const Header = ({ categories }: HeaderProps) => {
  const { data: session, isPending } = useSession();
  const user = session?.user;

  const pathname = usePathname();
  const activeCategorySlug = pathname?.startsWith('/category/') ? pathname.split('/')[2] : null;

  const [isAuthPending, setIsAuthPending] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  const handleLogin = async () => {
    try {
      setIsAuthPending(true);
      await signIn.social({ provider: 'google', callbackURL: '/' });
    } finally {
      setIsAuthPending(false);
    }
  };

  const handleLogout = async () => {
    try {
      setIsAuthPending(true);
      await signOut();
    } finally {
      setIsAuthPending(false);
    }
  };

  return (
    <Card className="sticky top-0 z-40 flex-row items-center justify-between gap-2 rounded-none px-4 py-3 sm:px-6 md:px-8">
      <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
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
                    onClick={handleLogout}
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
                  onClick={handleLogin}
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
                onClick={() => setIsMenuOpen(false)}
              >
                <HomeIcon size={16} />
                Início
              </ButtonLink>

              <ButtonLink
                href="/#ofertas"
                variant="outline"
                className="h-11 w-full justify-start"
                onClick={() => setIsMenuOpen(false)}
              >
                <PercentIcon size={16} />
                Ofertas
              </ButtonLink>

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
                    onClick={() => setIsMenuOpen(false)}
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

      <h1 className="text-lg font-semibold tracking-wide">
        <Link href="/" className="transition-colors hover:opacity-80">
          <span className="text-primary">FSW </span>Store
        </Link>
      </h1>

      <div className="flex items-center gap-2">
        <div className="hidden md:inline-flex">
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
              <DropdownMenuContent align="end">
                <DropdownMenuLabel className="text-foreground text-sm font-medium">
                  {user.name}
                  <span className="text-muted-foreground block text-xs font-normal">
                    {user.email}
                  </span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem disabled={isAuthPending} onClick={handleLogout}>
                  {isAuthPending ? <Loader2Icon className="animate-spin" /> : <LogOutIcon />}
                  Sair
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button variant="outline" disabled={isAuthPending} onClick={handleLogin}>
              {isAuthPending ? (
                <Loader2Icon size={16} className="animate-spin" />
              ) : (
                <LogInIcon size={16} />
              )}
              Fazer login
            </Button>
          )}

          <ButtonLink href="/#ofertas" variant="outline">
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

        <CartSheet />
      </div>
    </Card>
  );
};

export default Header;
