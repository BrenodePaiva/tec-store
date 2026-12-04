export type Category = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
};

export type CategorySummary = Pick<Category, 'id' | 'name' | 'slug'>;

export type CategoryOption = CategorySummary;

export type AdminCategory = Category & {
  productCount: number;
};
