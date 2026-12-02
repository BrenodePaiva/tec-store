import { TableHeader, TableRow, TableHead } from '@/components/ui/table';

const ProductsTableHead = () => {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>Produto</TableHead>
        <TableHead className="hidden md:table-cell">Categoria</TableHead>
        <TableHead>Preço</TableHead>
        <TableHead>Estoque</TableHead>
        <TableHead>Status</TableHead>
        <TableHead className="w-10">
          <span className="sr-only">Ações</span>
        </TableHead>
      </TableRow>
    </TableHeader>
  );
};

export default ProductsTableHead;
