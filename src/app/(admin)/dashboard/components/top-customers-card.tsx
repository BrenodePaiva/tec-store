import { UsersIcon } from 'lucide-react';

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
import type { TopCustomer } from '@/modules/analytics/domain';
import { formatMoney, money } from '@/shared/domain/money';

import DashboardEmptyState from './dashboard-empty-state';

const formatDate = (date: Date) =>
  date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    timeZone: 'America/Sao_Paulo',
  });

const TopCustomersCard = ({ customers }: { customers: TopCustomer[] }) => {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Top clientes</CardTitle>
        <CardDescription>Quem mais gastou no período.</CardDescription>
      </CardHeader>

      <CardContent>
        {customers.length === 0 ? (
          <DashboardEmptyState
            title="Sem compradores no período"
            description="Quando houver pedidos pagos, os clientes que mais gastaram aparecem aqui."
            icon={UsersIcon}
          />
        ) : (
          <Table>
            <TableCaption className="sr-only">Clientes que mais gastaram no período</TableCaption>

            <TableHeader>
              <TableRow>
                <TableHead>Cliente</TableHead>
                <TableHead className="hidden text-right sm:table-cell">Pedidos</TableHead>
                <TableHead className="text-right">Total pago</TableHead>
                <TableHead className="hidden text-right md:table-cell">Último pedido</TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {customers.map((customer) => (
                <TableRow key={customer.userId}>
                  <TableCell>
                    <div className="flex min-w-0 items-center gap-2">
                      <div className="flex min-w-0 flex-col">
                        <span className="max-w-56 truncate font-medium">{customer.name}</span>
                        <span className="text-muted-foreground max-w-56 truncate text-xs">
                          {customer.email}
                        </span>
                      </div>

                      {customer.isNew && (
                        <Badge variant="secondary" className="text-[10px]">
                          Novo
                        </Badge>
                      )}
                    </div>
                  </TableCell>

                  <TableCell className="hidden text-right tabular-nums sm:table-cell">
                    {customer.paidOrders.toLocaleString('pt-BR')}
                  </TableCell>

                  <TableCell className="text-right font-medium tabular-nums">
                    {formatMoney(money(customer.paidCents))}
                  </TableCell>

                  <TableCell className="text-muted-foreground hidden text-right tabular-nums md:table-cell">
                    {formatDate(customer.lastPaidAt)}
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

export default TopCustomersCard;
