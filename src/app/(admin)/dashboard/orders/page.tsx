import type { Metadata } from 'next';

import { ShoppingBagIcon } from 'lucide-react';

import { PageHeader } from '@/components/admin/page-header';
import { Card, CardContent } from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Pedidos',
};

export default function OrdersPage() {
  return (
    <>
      <PageHeader title="Pedidos" description="Acompanhe os pedidos realizados na loja." />

      <Card className="flex flex-1 items-center justify-center border-dashed">
        <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
          <ShoppingBagIcon className="text-muted-foreground size-8" />

          <p className="font-medium">Nenhum pedido por aqui</p>
          <p className="text-muted-foreground max-w-sm text-sm">
            A listagem de pedidos será implementada em breve.
          </p>
        </CardContent>
      </Card>
    </>
  );
}
