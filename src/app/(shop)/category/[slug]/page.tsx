import { Suspense } from 'react';

import type { Metadata } from 'next';

import { getCategories, getCategoryBySlug } from '@/app/_queries/catalog';

import CategoryContent from './components/category-content';
import CategorySkeleton from './components/category-skeleton';

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({
  params,
}: PageProps<'/category/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  return {
    title: category ? `${category.name} | FSW Store` : 'Categoria não encontrada | FSW Store',
  };
}

export default function CategoryPage({ params }: PageProps<'/category/[slug]'>) {
  return (
    <Suspense fallback={<CategorySkeleton />}>
      <CategoryContent params={params} />
    </Suspense>
  );
}
