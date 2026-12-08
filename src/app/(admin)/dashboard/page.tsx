import type { Metadata } from 'next';

import { CheckCircle2Icon, ReceiptTextIcon, ShoppingBagIcon, TrendingUpIcon } from 'lucide-react';

import { getDashboard } from '@/app/_queries/dashboard';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import PageHeader from '@/components/ui/page-header';
import { parseRangePreset, percentChange, type RangePreset } from '@/modules/analytics/domain';
import { formatMoney, money } from '@/shared/domain/money';

import CategoryRevenueCard from './components/category-revenue-card';
import CustomerSummaryCard from './components/customer-summary-card';
import DashboardEmptyState from './components/dashboard-empty-state';
import DashboardRangeFilter from './components/dashboard-range-filter';
import DemoDataBadge from './components/demo-data-badge';
import KpiCard from './components/kpi-card';
import LowStockCard from './components/low-stock-card';
import PaymentHealthCard from './components/payment-health-card';
import RevenueChart from './components/revenue-chart';
import TopCustomersCard from './components/top-customers-card';
import TopProductsCard from './components/top-products-card';

export const metadata: Metadata = {
  title: 'Dashboard',
};

const RANGE_LABELS: Record<RangePreset, string> = {
  '7d': 'últimos 7 dias',
  '30d': 'últimos 30 dias',
  '90d': 'últimos 90 dias',
  'current-month': 'mês atual',
  'previous-month': 'mês anterior',
};

const formatCents = (cents: number | null) => (cents === null ? '—' : formatMoney(money(cents)));

const formatPercent = (rate: number | null) =>
  rate === null
    ? '—'
    : rate.toLocaleString('pt-BR', {
        style: 'percent',
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });

const change = (current: number | null, previous: number | null) =>
  current === null || previous === null ? null : percentChange(current, previous);

export default async function DashboardPage({ searchParams }: PageProps<'/dashboard'>) {
  const params = await searchParams;
  const preset = parseRangePreset(params.range);
  const dashboard = await getDashboard(preset);

  const {
    current,
    previous,
    paymentHealth,
    daily,
    dailyPrevious,
    products,
    customers,
    hasDemoOrders,
  } = dashboard;

  const chartData = daily.map((point, index) => ({
    date: point.date,
    currentCents: point.revenueCents,
    previousCents: dailyPrevious[index]?.revenueCents ?? 0,
  }));

  const hasRevenue = chartData.some(
    (point) => point.currentCents !== 0 || point.previousCents !== 0,
  );
  const hasOrders = Object.values(paymentHealth.statusCounts).some((count) => count > 0);

  return (
    <>
      <PageHeader
        title="Dashboard"
        description={`Receita, produtos e clientes nos ${RANGE_LABELS[preset]}.`}
      >
        <div className="flex flex-wrap items-center justify-end gap-2">
          {hasDemoOrders && <DemoDataBadge />}
          <DashboardRangeFilter value={preset} />
        </div>
      </PageHeader>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          title="Receita líquida"
          value={formatCents(current.netRevenueCents)}
          delta={change(current.netRevenueCents, previous.netRevenueCents)}
          hint="Comparado ao período anterior"
          icon={TrendingUpIcon}
          sparkline={daily.map((point) => point.revenueCents)}
        />

        <KpiCard
          title="Pedidos pagos"
          value={current.paidOrders.toLocaleString('pt-BR')}
          delta={change(current.paidOrders, previous.paidOrders)}
          hint="Comparado ao período anterior"
          icon={ShoppingBagIcon}
          sparkline={daily.map((point) => point.orders)}
        />

        <KpiCard
          title="Ticket médio"
          value={formatCents(current.averageOrderValueCents)}
          delta={change(current.averageOrderValueCents, previous.averageOrderValueCents)}
          hint="Receita líquida ÷ pedidos pagos"
          icon={ReceiptTextIcon}
        />

        <KpiCard
          title="Taxa de aprovação"
          value={formatPercent(current.approvalRate)}
          delta={change(current.approvalRate, previous.approvalRate)}
          hint="Pedidos pagos ÷ (pagos + falhos)"
          icon={CheckCircle2Icon}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Receita no tempo</CardTitle>
            <CardDescription>
              Receita líquida diária nos {RANGE_LABELS[preset]}, comparada ao período anterior.
            </CardDescription>
          </CardHeader>

          <CardContent>
            {hasRevenue ? (
              <RevenueChart data={chartData} />
            ) : (
              <DashboardEmptyState
                title="Sem receita no período"
                description="Assim que houver pedidos pagos, a evolução diária aparece aqui."
              />
            )}
          </CardContent>
        </Card>

        <PaymentHealthCard
          statusCounts={paymentHealth.statusCounts}
          approvalRate={paymentHealth.approvalRate}
          refundRate={paymentHealth.refundRate}
          stalePendingCount={paymentHealth.stalePendingCount}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <TopProductsCard products={products.topProducts} />
        </div>

        <CategoryRevenueCard
          categories={products.categoryRevenue}
          totalRevenueCents={products.totalRevenueCents}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <CustomerSummaryCard summary={customers.summary} />

        <div className="lg:col-span-2">
          <TopCustomersCard customers={customers.topCustomers} />
        </div>
      </div>

      <LowStockCard products={products.lowStock} />

      {!hasOrders && (
        <p className="text-muted-foreground text-sm">
          Nenhum pedido encontrado neste período. Rode <code>npm run seed:demo</code> para gerar
          dados de demonstração.
        </p>
      )}
    </>
  );
}
