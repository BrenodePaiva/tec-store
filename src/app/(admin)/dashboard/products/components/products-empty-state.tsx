import { FilterIcon, PackageIcon } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';

const ProductsEmptyState = ({ hasFilters }: { hasFilters: boolean }) => {
  return (
    <Card className="flex flex-1 items-center justify-center border-dashed">
      <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
        {hasFilters ? (
          <FilterIcon className="text-muted-foreground size-8" />
        ) : (
          <PackageIcon className="text-muted-foreground size-8" />
        )}

        <p className="font-medium">
          {hasFilters ? 'Nenhum produto encontrado' : 'Nenhum produto cadastrado'}
        </p>
        <p className="text-muted-foreground max-w-sm text-sm">
          {hasFilters
            ? 'Tente ajustar os filtros ou limpe a busca.'
            : 'Os produtos cadastrados aparecerão aqui.'}
        </p>
      </CardContent>
    </Card>
  );
};

export default ProductsEmptyState;
