import { TableHead, TableHeader, TableRow } from '@/components/ui/table';

const ReviewsTableHead = () => {
  return (
    <TableHeader>
      <TableRow>
        <TableHead>Avaliação</TableHead>
        <TableHead className="hidden md:table-cell">Cliente</TableHead>
        <TableHead className="hidden sm:table-cell">Data</TableHead>
        <TableHead>Status</TableHead>
        <TableHead className="w-10">
          <span className="sr-only">Ações</span>
        </TableHead>
      </TableRow>
    </TableHeader>
  );
};

export default ReviewsTableHead;
