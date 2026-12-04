import Link from 'next/link';

import { getRecommendedProducts } from '@/app/_queries/catalog';
import ProductItem from '@/components/ui/product-item';

const RecommendedProducts = async ({
  category,
  excludeSlug,
}: {
  category: { id: string; name: string; slug: string };
  excludeSlug: string;
}) => {
  const products = await getRecommendedProducts({
    categoryId: category.id,
    excludeSlug,
    limit: 6,
  });

  if (products.length === 0) {
    return null;
  }

  return (
    <section
      aria-labelledby="recommended-heading"
      className="mx-auto w-full max-w-6xl px-4 pb-8 sm:px-6"
    >
      <div className="mb-4 flex items-end justify-between gap-4 md:mb-6">
        <h2 id="recommended-heading" className="text-2xl font-bold md:text-3xl">
          Mais em <span className="text-primary">{category.name}</span>
        </h2>
        <Link
          href={`/category/${category.slug}`}
          className="text-muted-foreground hover:text-foreground shrink-0 text-sm font-medium transition-colors"
        >
          Ver tudo
        </Link>
      </div>

      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-3">
        {products.map((product) => (
          <div key={product.id} className="w-48 shrink-0 snap-start sm:w-auto">
            <ProductItem product={product} />
          </div>
        ))}
      </div>
    </section>
  );
};

export default RecommendedProducts;
