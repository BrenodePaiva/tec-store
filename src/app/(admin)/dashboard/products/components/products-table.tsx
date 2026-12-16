import ProductsFilters from '@/app/(admin)/dashboard/products/components/products-filters';
import AdminPagination from '@/components/ui/admin-pagination';
import { Card } from '@/components/ui/card';
import { Table, TableBody, TableCaption } from '@/components/ui/table';
import {
  getAdminCategoryOptions,
  getAdminProducts,
  hasActiveFilters,
  listStripeSyncOutbox,
  parseAdminProductFilters,
  parseAdminProductsPage,
} from '@/modules/catalog';

import ProductRow from './product-row';
import ProductsEmptyState from './products-empty-state';
import ProductsTableHead from './products-table-head';
import StripeSyncOutbox from './stripe-sync-outbox';

const ProductsTable = async ({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) => {
  const params = await searchParams;
  const filters = parseAdminProductFilters(params);
  const page = parseAdminProductsPage(params);

  const [productsPage, categories, syncOutbox] = await Promise.all([
    getAdminProducts({ ...filters, page }),
    getAdminCategoryOptions(),
    listStripeSyncOutbox(),
  ]);

  const { products, total, page: currentPage, pageSize, totalPages } = productsPage;
  const filtersActive = hasActiveFilters(filters);

  return (
    <>
      <ProductsFilters categories={categories} />

      <StripeSyncOutbox
        items={syncOutbox.map((entry) => ({
          id: entry.id,
          productId: entry.productId,
          operation: entry.operation,
          status: entry.status,
          attempts: entry.attempts,
          lastError: entry.lastError,
        }))}
      />

      <Card className="mt-4 py-0">
        <Table>
          <TableCaption className="sr-only">Lista de produtos</TableCaption>
          <ProductsTableHead />

          <TableBody>
            {products.map((product) => (
              <ProductRow key={product.id} product={product} categories={categories} />
            ))}
          </TableBody>
        </Table>
      </Card>

      {total === 0 ? (
        <ProductsEmptyState hasFilters={filtersActive} />
      ) : (
        <AdminPagination
          basePath="/dashboard/products"
          page={currentPage}
          pageSize={pageSize}
          total={total}
          totalPages={totalPages}
          searchParams={params}
          item={{ singular: 'produto', plural: 'produtos' }}
        />
      )}
    </>
  );
};

export default ProductsTable;
