import { PackageIcon } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';

const CategoriesEmptyState = () => {
  return (
    <Card className="mt-4 flex items-center justify-center border-dashed">
      <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
        <PackageIcon className="text-muted-foreground size-8" />

        <p className="font-medium">Nenhuma categoria cadastrada</p>
        <p className="text-muted-foreground max-w-sm text-sm">
          As categorias cadastradas aparecerão aqui.
        </p>
      </CardContent>
    </Card>
  );
};

export default CategoriesEmptyState;
