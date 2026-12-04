import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCaption } from '@/components/ui/table';
import { getAdminCategories } from '@/modules/catalog';

import CategoriesEmptyState from './categories-empty-state';
import CategoriesTableHead from './categories-table-head';
import CategoryRow from './category-row';

const CategoriesTable = async () => {
  const { categories } = await getAdminCategories();

  if (categories.length === 0) {
    return <CategoriesEmptyState />;
  }

  return (
    <Card className="mt-4 py-0">
      <Table>
        <TableCaption className="sr-only">Lista de categorias</TableCaption>
        <CategoriesTableHead />

        <TableBody>
          {categories.map((category) => (
            <CategoryRow key={category.id} category={category} />
          ))}
        </TableBody>
      </Table>
    </Card>
  );
};

export default CategoriesTable;
