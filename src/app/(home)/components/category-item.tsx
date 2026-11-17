import Link from 'next/link';

import { Badge } from '@/components/ui/badge';
import type { Category } from '@/generated/prisma/client';
import { CategoryIcon } from '@/lib/category-icons';

type CategoryItemProps = {
  category: Category;
};

const CategoryItem = ({ category }: CategoryItemProps) => {
  return (
    <Link href={`/categoria/${category.slug}`} className="block w-full">
      <Badge
        variant="outline"
        className="flex w-full items-center justify-center gap-2 rounded-lg py-3"
      >
        <CategoryIcon slug={category.slug} />
        <span className="text-xs font-bold">{category.name}</span>
      </Badge>
    </Link>
  );
};

export default CategoryItem;
