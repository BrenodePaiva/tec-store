import Link from 'next/link';

import type { ProductWithImages } from '@/lib/product';

import ProductItem from '../../../../components/ui/product-item';

type DiscountSectionProps = {
  products: ProductWithImages[];
};

const DiscountSection = ({ products }: DiscountSectionProps) => {
  if (products.length === 0) {
    return null;
  }

  return (
    <section id="ofertas" className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      <div className="mb-4 flex items-center justify-between gap-4 md:mb-6">
        <h2 className="text-2xl font-bold md:mb-6 md:text-3xl">
          Ofertas <span className="text-primary">especiais</span>
        </h2>
        <Link
          href={`/offers`}
          className="text-muted-foreground hover:text-foreground shrink-0 text-sm font-medium transition-colors"
        >
          Ver tudo
        </Link>
      </div>

      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {products.map((product) => (
          <div key={product.id} className="w-48 shrink-0 snap-start sm:w-auto">
            <ProductItem product={product} />
          </div>
        ))}
      </div>
    </section>
  );
};

export default DiscountSection;
