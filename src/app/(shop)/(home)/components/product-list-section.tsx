import type { ProductWithImages } from '@/lib/product';

import ProductItem from '../../../../components/ui/product-item';

type ProductListSectionProps = {
  products: ProductWithImages[];
};

const ProductListSection = ({ products }: ProductListSectionProps) => {
  return (
    <section className="mx-auto w-full max-w-6xl px-4 sm:px-6">
      <h2 className="mb-4 text-2xl font-bold md:mb-6 md:text-3xl">Catálogo</h2>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {products.map((product) => (
          <ProductItem key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
};

export default ProductListSection;
