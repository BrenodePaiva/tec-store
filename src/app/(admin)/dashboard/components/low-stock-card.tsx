import Image from 'next/image';
import Link from 'next/link';

import { PackageIcon } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { LowStockProduct } from '@/modules/analytics/domain';

const LowStockCard = ({ products }: { products: LowStockProduct[] }) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Estoque baixo</CardTitle>
        <CardDescription>Produtos ativos com 5 unidades ou menos.</CardDescription>
      </CardHeader>

      <CardContent>
        {products.length === 0 ? (
          <p className="text-muted-foreground text-sm">Nenhum produto com estoque baixo.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {products.map((product) => (
              <li key={product.id} className="flex items-center gap-3 rounded-lg border p-3">
                <div className="bg-muted relative flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md">
                  {product.imageUrl ? (
                    <Image
                      src={product.imageUrl}
                      alt=""
                      fill
                      sizes="40px"
                      className="object-contain"
                    />
                  ) : (
                    <PackageIcon className="text-muted-foreground size-5" />
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col">
                  <Link
                    href={`/dashboard/products?q=${encodeURIComponent(product.name)}`}
                    className="truncate text-sm font-medium hover:underline"
                  >
                    {product.name}
                  </Link>
                  <span className="text-muted-foreground truncate text-xs">{product.slug}</span>
                </div>

                <Badge variant={product.stock === 0 ? 'destructive' : 'secondary'}>
                  {product.stock === 0 ? 'Esgotado' : `${product.stock} un.`}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
};

export default LowStockCard;
