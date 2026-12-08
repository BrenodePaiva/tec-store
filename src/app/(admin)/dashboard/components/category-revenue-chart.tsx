'use client';

import { Bar, BarChart, CartesianGrid, LabelList, Tooltip, XAxis, YAxis } from 'recharts';

import { ChartContainer, type ChartConfig } from '@/components/ui/chart';
import type { CategoryRevenue } from '@/modules/analytics/domain';
import { formatMoney, money } from '@/shared/domain/money';

const chartConfig = {
  receita: { label: 'Receita líquida', color: 'var(--chart-3)' },
} satisfies ChartConfig;

const formatShare = (share: number | null) =>
  share === null
    ? '—'
    : share.toLocaleString('pt-BR', {
        style: 'percent',
        minimumFractionDigits: 0,
        maximumFractionDigits: 1,
      });

type TooltipPayload = Array<{
  value?: number | string;
}>;

const CategoryTooltip = ({
  active,
  label,
  payload,
}: {
  active?: boolean;
  label?: string | number;
  payload?: TooltipPayload;
}) => {
  if (!active || !payload?.length) return null;

  return (
    <div className="border-border/50 bg-background grid min-w-40 gap-1 rounded-lg border px-2.5 py-1.5 text-xs shadow-xl">
      <p className="font-medium">{label}</p>

      <div className="flex items-center justify-between gap-3">
        <span className="text-muted-foreground">Receita líquida</span>
        <span className="font-mono font-medium tabular-nums">
          {formatMoney(money(Math.round(Number(payload[0]?.value ?? 0))))}
        </span>
      </div>
    </div>
  );
};

const CategoryRevenueChart = ({ data }: { data: CategoryRevenue[] }) => {
  const chartData = data.map((category) => ({
    name: category.name,
    revenueCents: category.revenueCents,
    shareLabel: formatShare(category.share),
  }));

  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-56 w-full">
      <BarChart
        data={chartData}
        layout="vertical"
        margin={{ top: 0, right: 44, bottom: 0, left: 0 }}
      >
        <CartesianGrid horizontal={false} />

        <XAxis type="number" hide />
        <YAxis dataKey="name" type="category" tickLine={false} axisLine={false} width={96} />

        <Tooltip content={<CategoryTooltip />} cursor={false} />

        <Bar dataKey="revenueCents" fill="var(--color-receita)" radius={[0, 4, 4, 0]} barSize={14}>
          <LabelList
            dataKey="shareLabel"
            position="right"
            fill="var(--muted-foreground)"
            fontSize={10}
          />
        </Bar>
      </BarChart>
    </ChartContainer>
  );
};

export default CategoryRevenueChart;
