import { cacheLife } from 'next/cache';
import Image from 'next/image';

import CategorySection from '@/app/(shop)/(home)/components/category-section';
import DiscountSection from '@/app/(shop)/(home)/components/discount-section';
import ProductListSection from '@/app/(shop)/(home)/components/product-list-section';
import { getCategories } from '@/lib/categories';
import { prisma } from '@/lib/prisma';
import { toProductWithImages } from '@/lib/product';

const getDiscountedProducts = async () => {
  'use cache';
  cacheLife('hours');
  const products = await prisma.product.findMany({
    where: { discountPercentage: { gt: 0 }, isActive: true },
    orderBy: { discountPercentage: 'desc' },
    take: 8,
    include: { images: true },
  });

  return products.map(toProductWithImages);
};

const getCatalogProducts = async () => {
  'use cache';
  cacheLife('hours');
  const products = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { createdAt: 'desc' },
    include: { images: true },
  });

  return products.map(toProductWithImages);
};

const Home = async () => {
  const [categories, discountedProducts, catalogProducts] = await Promise.all([
    getCategories(),
    getDiscountedProducts(),
    getCatalogProducts(),
  ]);

  return (
    <div className="flex flex-col gap-12 py-8 md:gap-16 md:py-12">
      <Image
        src="/banner-home-01.png"
        height={0}
        width={0}
        className="h-auto w-full px-5"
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
};

export default Home;
