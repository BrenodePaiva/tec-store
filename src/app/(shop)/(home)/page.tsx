import Image from 'next/image';

import { getCategories, getDiscountedProducts, getProducts } from '@/app/_queries/catalog';
import CategorySection from '@/app/(shop)/(home)/components/category-section';
import DiscountSection from '@/app/(shop)/(home)/components/discount-section';
import ProductListSection from '@/app/(shop)/(home)/components/product-list-section';
import { HOME_CATALOG_PRODUCTS_LIMIT } from '@/modules/catalog/domain';

export default async function Home() {
  const [categories, discountedProducts, catalogProducts] = await Promise.all([
    getCategories(),
    getDiscountedProducts({ limit: 8 }),
    getProducts({ limit: HOME_CATALOG_PRODUCTS_LIMIT }),
  ]);

  return (
    <div className="flex flex-col gap-12 py-8 md:gap-16 md:py-12">
      <Image
        src="/banner-home-01.png"
        height={0}
        width={0}
        className="h-auto w-full px-5 lg:hidden"
        sizes="100vw"
        alt="Até 55% de desconto esse mês!"
      />

      <Image
        src="/banner-desktop-offer.png"
        height={0}
        width={0}
        className="hidden h-auto w-full lg:block"
        sizes="100vw"
        alt="Até 55% de desconto esse mês!"
      />

      <CategorySection categories={categories} />

      <DiscountSection products={discountedProducts} />

      <Image
        src="/banner-home-02.png"
        height={0}
        width={0}
        className="h-auto w-full px-5"
        sizes="100vw"
        alt="Até 55% de desconto em mouse!"
      />
      <ProductListSection products={catalogProducts} />
    </div>
  );
}
