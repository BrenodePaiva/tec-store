import Image from 'next/image';
import Link from 'next/link';

import { PackageIcon } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { TopProduct } from '@/modules/analytics/domain';
import { formatMoney, money } from '@/shared/domain/money';

import DashboardEmptyState from './dashboard-empty-state';

const formatShare = (share: number | null) =>
  share === null
    ? '—'
    : share.toLocaleString('pt-BR', {
        style: 'percent',
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });

const TopProductsCard = ({ products }: { products: TopProduct[] }) => {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Produtos mais vendidos</CardTitle>
        <CardDescription>Receita líquida dos itens vendidos no período.</CardDescription>
      </CardHeader>

      <CardContent>
        {products.length === 0 ? (
          <DashboardEmptyState
            title="Sem vendas no período"
            description="Quando houver pedidos pagos, os produtos mais vendidos aparecem aqui."
            icon={PackageIcon}
          />
        ) : (
          <Table>
            <TableCaption className="sr-only">Produtos mais vendidos no período</TableCaption>

            <TableHeader>
              <TableRow>
                <TableHead>Produto</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Unidades</TableHead>
                <TableHead className="text-right">Receita</TableHead>
                <TableHead className="hidden text-right md:table-cell">Participação</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {products.map((product) => (
                <TableRow key={product.productId ?? `${product.name}-${product.slug ?? ''}`}>
                  <TableCell>
                    <div className="flex items-center gap-3">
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

                      <div className="flex min-w-0 flex-col">
                        <div className="flex items-center gap-1.5">
                          {product.productId && product.slug ? (
                            <Link
                              href={`/dashboard/products?q=${encodeURIComponent(product.name)}`}
                              className="max-w-56 truncate font-medium hover:underline"
                            >
                              {product.name}
                            </Link>
                          ) : (
                            <span className="max-w-56 truncate font-medium">{product.name}</span>
                          )}

                          {!product.productId && (
                            <Badge variant="outline" className="text-[10px]">
                              Removido
                            </Badge>
                          )}
                        </div>

                        <span className="text-muted-foreground max-w-56 truncate text-xs">
                          {product.categoryName ?? 'Sem categoria'}
                        </span>
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="hidden text-right tabular-nums sm:table-cell">
                    {product.units.toLocaleString('pt-BR')}
                  </TableCell>

                  <TableCell className="text-right font-medium tabular-nums">
                    {formatMoney(money(product.revenueCents))}
                  </TableCell>

                  <TableCell className="text-muted-foreground hidden text-right tabular-nums md:table-cell">
                    {formatShare(product.share)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </CardContent>
    </Card>
  );
};

export default TopProductsCard;
