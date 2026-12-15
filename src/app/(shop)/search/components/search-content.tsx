import Link from 'next/link';

import { SearchIcon, SearchXIcon } from 'lucide-react';

import { searchProducts } from '@/app/_queries/catalog';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb';
import { ButtonLink } from '@/components/ui/button-link';
import ProductItem from '@/components/ui/product-item';
import { SEARCH_DEFAULT_LIMIT, normalizeProductSearchQuery } from '@/modules/catalog/domain';

type SearchContentProps = {
  searchParams: Promise<{ q?: string | string[] }>;
};

const readQuery = (value: string | string[] | undefined) => {
  const raw = Array.isArray(value) ? value[0] : value;

  return raw ? normalizeProductSearchQuery(raw) : '';
};

const SearchContent = async ({ searchParams }: SearchContentProps) => {
  const params = await searchParams;
  const query = readQuery(params.q);
  const products = query ? await searchProducts(query) : [];

  return (
    <div className="flex flex-col gap-8 py-8 md:py-12">
      <header className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <Breadcrumb aria-label="Trilha de navegação" className="mb-2">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href="/" />}>Início</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage className="font-medium">Busca</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <h1 className="text-3xl font-bold md:text-4xl">
          {query ? (
            <>
              Resultados para <span className="text-primary">“{query}”</span>
            </>
          ) : (
            'Buscar produtos'
          )}
        </h1>

        {query ? (
          <p className="text-muted-foreground mt-2 text-sm">
            {products.length === SEARCH_DEFAULT_LIMIT
              ? `Mostrando até ${SEARCH_DEFAULT_LIMIT} produtos encontrados`
              : products.length === 1
                ? '1 produto encontrado'
                : `${products.length} produtos encontrados`}
          </p>
        ) : (
          <p className="text-muted-foreground mt-2 max-w-2xl">
            Digite um termo no campo de busca para encontrar produtos por nome ou palavra-chave.
          </p>
        )}
      </header>

      <section className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        {!query ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
            <SearchIcon className="text-muted-foreground size-10" aria-hidden="true" />
            <p className="text-lg font-medium">O que você procura?</p>
            <p className="text-muted-foreground max-w-md text-sm">
              Use o campo de busca no topo da página para pesquisar por nome ou palavra-chave.
            </p>
          </div>
        ) : products.length === 0 ? (
          <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
            <SearchXIcon className="text-muted-foreground size-10" aria-hidden="true" />
            <p className="text-lg font-medium">Nenhum produto encontrado</p>
            <p className="text-muted-foreground max-w-md text-sm">
              Não encontramos resultados para “{query}”. Verifique a ortografia ou tente outra
              palavra-chave.
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <ButtonLink href="/offers" variant="outline">
                Ver ofertas
              </ButtonLink>
              <ButtonLink href="/" variant="outline">
                Voltar ao início
              </ButtonLink>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
            {products.map((product) => (
              <ProductItem key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

export default SearchContent;
