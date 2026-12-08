import { UsersIcon } from 'lucide-react';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { CustomerSummary } from '@/modules/analytics/domain';
import { formatMoney, money } from '@/shared/domain/money';

import DashboardEmptyState from './dashboard-empty-state';

const formatRate = (rate: number | null) =>
  rate === null
    ? '—'
    : rate.toLocaleString('pt-BR', {
        style: 'percent',
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });

const Metric = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col gap-0.5">
    <span className="text-muted-foreground text-xs">{label}</span>
    <span className="text-lg font-semibold tabular-nums">{value}</span>
  </div>
);

const CustomerSummaryCard = ({ summary }: { summary: CustomerSummary }) => {
  const { buyers, newCustomers, returningCustomers, averageSpendCents, repeatRate } = summary;

  const newShare = buyers > 0 ? newCustomers / buyers : 0;
  const returningShare = buyers > 0 ? returningCustomers / buyers : 0;

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Clientes</CardTitle>
        <CardDescription>Quem comprou no período e como voltou a comprar.</CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {buyers === 0 ? (
          <DashboardEmptyState
            title="Sem compradores"
            description="Quando houver pedidos pagos, o resumo de clientes aparece aqui."
            icon={UsersIcon}
          />
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4">
              <Metric label="Compradores" value={buyers.toLocaleString('pt-BR')} />
              <Metric
                label="Gasto médio"
                value={averageSpendCents === null ? '—' : formatMoney(money(averageSpendCents))}
              />
              <Metric label="Novos" value={newCustomers.toLocaleString('pt-BR')} />
              <Metric label="Recorrentes" value={returningCustomers.toLocaleString('pt-BR')} />
            </div>

            <div className="flex flex-col gap-2 border-t pt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="bg-chart-2 size-2 rounded-[2px]" aria-hidden="true" />
                  Novos
                </span>
                <span className="text-muted-foreground tabular-nums">{formatRate(newShare)}</span>
              </div>

              <div
                className="bg-muted flex h-2 overflow-hidden rounded-full"
                role="img"
                aria-label={`${formatRate(newShare)} de novos clientes e ${formatRate(returningShare)} de recorrentes`}
              >
                <div className="bg-chart-2" style={{ width: `${newShare * 100}%` }} />
                <div className="bg-chart-1" style={{ width: `${returningShare * 100}%` }} />
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-1.5">
                  <span className="bg-chart-1 size-2 rounded-[2px]" aria-hidden="true" />
                  Recorrentes
                </span>
                <span className="text-muted-foreground tabular-nums">
                  {formatRate(returningShare)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t pt-3">
              <span className="text-muted-foreground text-sm">Taxa de recompra</span>
              <span className="text-lg font-semibold tabular-nums">{formatRate(repeatRate)}</span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default CustomerSummaryCard;
