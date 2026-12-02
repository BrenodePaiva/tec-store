import { TableHeader, TableRow, TableHead } from '@/components/ui/table';

const CategoriesTableHead = () => {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>Categoria</TableHead>
        <TableHead>Descrição</TableHead>
        <TableHead>Produtos</TableHead>
        <TableHead className="w-10">
          <span className="sr-only">Ações</span>
        </TableHead>
      </TableRow>
    </TableHeader>
  );
};

export default CategoriesTableHead;
