import { cacheLife } from 'next/cache';
import Image from 'next/image';

import CategorySection from '@/app/(home)/components/category-section';
import { prisma } from '@/lib/prisma';

const getCategories = async () => {
  'use cache';
  cacheLife('hours');
  return prisma.category.findMany({ orderBy: { name: 'asc' } });
};

const Home = async () => {
  const [categories] = await Promise.all([getCategories()]);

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
    </div>
  );
};

export default Home;
