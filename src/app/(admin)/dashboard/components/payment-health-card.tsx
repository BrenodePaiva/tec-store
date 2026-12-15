'use client';

import { cn } from 'cn';
import { ClockIcon } from 'lucide-react';
import { Cell, Pie, PieChart } from 'recharts';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { ORDER_STATUSES, type OrderStatus } from '@/modules/analytics/domain';
import { statusLabels } from '@/modules/orders/domain';

type PaymentHealthCardProps = {
  statusCounts: Record<OrderStatus, number>;
  approvalRate: number | null;
  refundRate: number | null;
  stalePendingCount: number;
};

const STATUS_COLORS: Record<OrderStatus, string> = {
  PAID: 'var(--chart-2)',
  PENDING: 'var(--chart-3)',
  FAILED: 'var(--chart-5)',
  CANCELED: 'var(--chart-4)',
  REFUNDED: 'var(--chart-1)',
};

const chartConfig: ChartConfig = Object.fromEntries(
  ORDER_STATUSES.map((status) => [
    status,
    {
      label: statusLabels[status] ?? status,
      color: STATUS_COLORS[status],
    },
  ]),
);

const formatRate = (rate: number | null) =>
  rate === null
    ? '—'
    : rate.toLocaleString('pt-BR', {
        style: 'percent',
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });

const PaymentHealthCard = ({
  statusCounts,
  approvalRate,
  refundRate,
  stalePendingCount,
}: PaymentHealthCardProps) => {
  const entries = ORDER_STATUSES.map((status) => ({
    status,
    label: statusLabels[status] ?? status,
    count: statusCounts[status],
  })).filter((entry) => entry.count > 0);

  const total = entries.reduce((sum, entry) => sum + entry.count, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Saúde de pagamento</CardTitle>
        <CardDescription>Status dos pedidos no período selecionado.</CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {total === 0 ? (
          <p className="text-muted-foreground py-8 text-center text-sm">Sem pedidos no período.</p>
        ) : (
          <>
            <div className="relative mx-auto h-44 w-44">
              <ChartContainer config={chartConfig} className="aspect-square h-44 w-44">
                <PieChart>
                  <ChartTooltip content={<ChartTooltipContent nameKey="status" />} />
                  <Pie
                    data={entries}
                    dataKey="count"
                    nameKey="status"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={2}
                    strokeWidth={0}
                  >
                    {entries.map((entry) => (
                      <Cell key={entry.status} fill={STATUS_COLORS[entry.status]} />
                    ))}
                  </Pie>
                </PieChart>
              </ChartContainer>

              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-semibold tabular-nums">{total}</span>
                <span className="text-muted-foreground text-xs">pedidos</span>
              </div>
            </div>

            <ul className="grid gap-1.5">
              {entries.map((entry) => (
                <li key={entry.status} className="flex items-center justify-between gap-2 text-sm">
                  <span className="flex items-center gap-2">
                    <span
                      className="size-2 rounded-[2px]"
                      style={{ backgroundColor: STATUS_COLORS[entry.status] }}
                      aria-hidden="true"
                    />
                    {entry.label}
                  </span>
                  <span className="text-muted-foreground tabular-nums">{entry.count}</span>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="grid grid-cols-2 gap-3 border-t pt-3">
          <div className="flex flex-col gap-0.5">
            <span className="text-muted-foreground text-xs">Aprovação</span>
            <span className="text-lg font-semibold tabular-nums">{formatRate(approvalRate)}</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="text-muted-foreground text-xs">Reembolso</span>
            <span className="text-lg font-semibold tabular-nums">{formatRate(refundRate)}</span>
          </div>
        </div>

        <p
          className={cn(
            'flex items-center gap-1.5 text-xs',
            stalePendingCount > 0 ? 'text-destructive' : 'text-muted-foreground',
          )}
        >
          <ClockIcon className="size-3.5" aria-hidden="true" />
          {stalePendingCount > 0
            ? `${stalePendingCount} pendente(s) há mais de 30 min`
            : 'Nenhum pendente antigo'}
        </p>
      </CardContent>
    </Card>
  );
};

export default PaymentHealthCard;
