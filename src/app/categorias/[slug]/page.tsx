import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { ChevronRightIcon } from 'lucide-react';

import ProductItem from '@/components/ui/product-item';
import { getCategories, getCategoryBySlug, getCategoryWithProducts } from '@/lib/categories';
import { toProductWithImages } from '@/lib/product';

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<'/categorias/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  return {
    title: category ? `${category.name} | FSW Store` : 'Categoria não encontrada | FSW Store',
  };
}

const CategoriaPage = async ({ params }: PageProps<'/categorias/[slug]'>) => {
  const { slug } = await params;
  const category = await getCategoryWithProducts(slug);

  if (!category) {
    notFound();
  }

  const products = category.products.map(toProductWithImages);

  return (
    <div className="flex flex-col gap-8 py-8 md:py-12">
      <header className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        <nav
          aria-label="Trilha de navegação"
          className="text-muted-foreground mb-2 flex items-center gap-1 text-sm"
        >
          <Link href="/" className="hover:text-foreground transition-colors">
            Início
          </Link>
          <ChevronRightIcon size={14} />
          <span className="text-foreground font-medium">{category.name}</span>
        </nav>

        <h1 className="text-3xl font-bold md:text-4xl">{category.name}</h1>
        {category.description && (
          <p className="text-muted-foreground mt-2 max-w-2xl">{category.description}</p>
        )}
        <p className="text-muted-foreground mt-2 text-sm">
          {products.length === 1 ? '1 produto' : `${products.length} produtos`}
        </p>
      </header>

      <section className="mx-auto w-full max-w-6xl px-4 sm:px-6">
        {products.length === 0 ? (
          <p className="text-muted-foreground">
            Nenhum produto disponível nesta categoria no momento.
          </p>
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

export default CategoriaPage;
