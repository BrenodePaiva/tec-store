import ProductsFilters from '@/app/(admin)/dashboard/products/components/products-filters';
import ProductsPagination from '@/app/(admin)/dashboard/products/components/products-pagination';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCaption } from '@/components/ui/table';
import { getAdminCategoryOptions } from '@/lib/categories';
import { getAdminProducts } from '@/lib/products';
import {
  parseAdminProductsPage,
  parseAdminProductFilters,
  hasActiveFilters,
} from '@/lib/products-filters';

import ProductRow from './product-row';
import ProductsEmptyState from './products-empty-state';
import ProductsTableHead from './products-table-head';

const ProductsTable = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
  const params = await searchParams;
  const filters = parseAdminProductFilters(params);
  const page = parseAdminProductsPage(params);

  const [productsPage, categories] = await Promise.all([
    getAdminProducts({ ...filters, page }),
    getAdminCategoryOptions(),
  ]);

  const { products, total, page: currentPage, pageSize, totalPages } = productsPage;
  const filtersActive = hasActiveFilters(filters);

  return (
    <>
      <ProductsFilters categories={categories} />

      <Card className="mt-4 py-0">
        <Table>
          <TableCaption className="sr-only">Lista de produtos</TableCaption>
          <ProductsTableHead />

          <TableBody>
            {products.map((product) => (
              <ProductRow key={product.id} product={product} />
            ))}
          </TableBody>
        </Table>
      </Card>

      {total === 0 ? (
        <ProductsEmptyState hasFilters={filtersActive} />
      ) : (
        <ProductsPagination
          page={currentPage}
          pageSize={pageSize}
          total={total}
          totalPages={totalPages}
          searchParams={params}
        />
      )}
    </>
  );
};

export default ProductsTable;
