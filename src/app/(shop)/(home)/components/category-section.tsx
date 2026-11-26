import type { Category } from '@/generated/prisma/client';

import CategoryItem from './category-item';

type CategorySectionProps = {
  categories: Category[];
};

const CategorySection = ({ categories }: CategorySectionProps) => {
  return (
    <section id="categorias" className="w-full px-5">
      <div className="grid grid-cols-2 gap-x-4 gap-y-2 md:mx-0 md:grid md:grid-cols-3 md:px-0 lg:grid-cols-6">
        {categories.map((category) => (
          <CategoryItem key={category.id} category={category} />
        ))}
      </div>
    </section>
  );
};

export default CategorySection;
