import Link from 'next/link';

import type { Category } from '@/generated/prisma/client';

import CopyrightYear from './copyright-year';

type FooterProps = {
  categories: Category[];
};

const Footer = ({ categories }: FooterProps) => {
  return (
    <footer className="bg-background border-border mt-16 border-t">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-10 sm:px-6 md:flex-row md:justify-between md:gap-8 md:py-14">
        <div className="flex flex-col items-center gap-2 md:items-start">
          <h2 className="text-lg font-semibold tracking-wide">
            <Link href="/" className="transition-colors hover:opacity-80">
              <span className="text-primary">FSW </span>Store
            </Link>
          </h2>
          <p className="text-muted-foreground text-sm">Sua loja de periféricos e eletrônicos</p>
        </div>

        <nav aria-label="Categorias" className="flex flex-col items-center gap-3 md:items-start">
          <h3 className="text-foreground text-sm font-semibold">Categorias</h3>
          <ul className="grid grid-cols-2 gap-x-8 gap-y-2 sm:grid-cols-3 md:flex md:flex-col md:gap-2">
            {categories.map((category) => (
              <li key={category.id}>
                <Link
                  href={`/categoria/${category.slug}`}
                  className="text-muted-foreground hover:text-foreground text-sm transition-colors"
                >
                  {category.name}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>

      <div className="border-border border-t">
        <p className="text-muted-foreground mx-auto w-full max-w-6xl px-4 py-4 text-center text-xs sm:px-6 md:text-left">
          © <CopyrightYear /> FSW Store. Todos os direitos reservados.
        </p>
      </div>
    </footer>
  );
};

export default Footer;
