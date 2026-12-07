'use client';
import { Suspense, useState } from 'react';

import Link from 'next/link';

import CartSheet from '@/components/ui/cart-sheet';
import DesktopNav from '@/components/ui/desktop-nav';
import HeaderSearch, { HeaderSearchFallback } from '@/components/ui/header-search';
import MobileMenu from '@/components/ui/mobile-menu';
import type { Category } from '@/generated/prisma/client';
import { useSession, signIn, signOut } from '@/lib/auth-client';

import { Card } from './card';

type HeaderProps = {
  categories: Category[];
};

const Header = ({ categories }: HeaderProps) => {
  const { data: session, isPending } = useSession();
  const user = session?.user;

  const [isAuthPending, setIsAuthPending] = useState(false);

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
      <MobileMenu
        categories={categories}
        isPending={isPending}
        user={user}
        isAuthPending={isAuthPending}
        onLogin={handleLogin}
        onLogout={handleLogout}
      />

      <h1 className="text-lg font-semibold tracking-wide">
        <Link href="/" className="transition-colors hover:opacity-80">
          <span className="text-primary">FSW </span>Store
        </Link>
      </h1>

      <Suspense fallback={<HeaderSearchFallback />}>
        <HeaderSearch />
      </Suspense>

      <div className="flex flex-1 items-center justify-end gap-2">
        <DesktopNav
          categories={categories}
          isPending={isPending}
          user={user}
          isAuthPending={isAuthPending}
          onLogin={handleLogin}
          onLogout={handleLogout}
        />

        <CartSheet />
      </div>
    </Card>
  );
};

export default Header;
