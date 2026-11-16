import Link from 'next/link';

import {
  HomeIcon,
  ListOrderedIcon,
  LogInIcon,
  MenuIcon,
  PercentIcon,
  ShoppingCartIcon,
} from 'lucide-react';

import { Button } from './button';
import { Card } from './card';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from './sheet';

const Header = () => {
  return (
    <Card className="sticky top-0 z-40 flex-row items-center justify-between gap-2 rounded-none px-4 py-3 sm:px-6 md:px-8">
      <Sheet>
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

          <nav className="mt-2 flex flex-col gap-2">
            <Button variant="outline" className="h-11 w-full justify-start">
              <LogInIcon size={16} />
              Fazer login
            </Button>

            <Button variant="outline" className="h-11 w-full justify-start">
              <HomeIcon size={16} />
              Início
            </Button>

            <Button variant="outline" className="h-11 w-full justify-start">
              <PercentIcon size={16} />
              Ofertas
            </Button>

            <Button variant="outline" className="h-11 w-full justify-start">
              <ListOrderedIcon size={16} />
              Catálogo
            </Button>
          </nav>
        </SheetContent>
      </Sheet>

      <h1 className="text-lg font-semibold tracking-wide">
        <Link href="/" className="transition-colors hover:opacity-80">
          <span className="text-primary">FSW </span>Store
        </Link>
      </h1>

      <div className="flex items-center gap-2">
        <div className="hidden md:inline-flex">
          <Button variant="outline">
            <LogInIcon size={16} />
            Fazer login
          </Button>

          <Button variant="outline">
            <PercentIcon size={16} />
            Ofertas
          </Button>
        </div>

        <Button size="icon" variant="outline" aria-label="Abrir carrinho">
          <ShoppingCartIcon />
        </Button>
      </div>
    </Card>
  );
};

export default Header;
