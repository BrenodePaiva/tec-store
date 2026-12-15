import Link from 'next/link';
import { notFound } from 'next/navigation';

import { getCategoryWithProducts } from '@/app/_queries/catalog';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb';
import ProductItem from '@/components/ui/product-item';
import { CATEGORY_PRODUCTS_LIMIT } from '@/modules/catalog/domain';

const CategoryContent = async ({ params }: { params: Promise<{ slug: string }> }) => {
  const { slug } = await params;
  const category = await getCategoryWithProducts(slug);

  if (!category) {
    notFound();
  }

  const products = category.products;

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
              <BreadcrumbPage className="font-medium">{category.name}</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <h1 className="text-3xl font-bold md:text-4xl">{category.name}</h1>
        {category.description && (
          <p className="text-muted-foreground mt-2 max-w-2xl">{category.description}</p>
        )}
        <p className="text-muted-foreground mt-2 text-sm">
          {products.length === CATEGORY_PRODUCTS_LIMIT
            ? `Mostrando até ${CATEGORY_PRODUCTS_LIMIT} produtos`
            : products.length === 1
              ? '1 produto'
              : `${products.length} produtos`}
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

export default CategoryContent;
