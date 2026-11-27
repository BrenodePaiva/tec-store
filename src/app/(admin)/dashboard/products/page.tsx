import type { Metadata } from 'next';

import { PackageIcon } from 'lucide-react';

import { PageHeader } from '@/components/admin/page-header';
import { Card, CardContent } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Produtos',
};

export default function ProductsPage() {
  return (
    <>
      <PageHeader title="Produtos" description="Gerencie o catálogo de produtos da loja." />

      <Card className="flex flex-1 items-center justify-center border-dashed">
        <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
          <PackageIcon className="text-muted-foreground size-8" />

          <p className="font-medium">Nenhum produto cadastrado</p>
          <p className="text-muted-foreground max-w-sm text-sm">
            A listagem e o cadastro de produtos serão implementados em breve.
          </p>
        </CardContent>
      </Card>
    </>
  );
}
