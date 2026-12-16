'use client';

import { Area, AreaChart, CartesianGrid, Tooltip, XAxis, YAxis } from 'recharts';

import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  type ChartConfig,
} from '@/components/ui/chart';
import { formatMoney, money, moneyToMajorUnits } from '@/shared/domain/money';

type RevenueChartPoint = {
  date: string;
  currentCents: number;
  previousCents: number;
};

const chartConfig = {
  atual: { label: 'Período atual', color: 'var(--chart-1)' },
  anterior: { label: 'Período anterior', color: 'var(--chart-2)' },
} satisfies ChartConfig;

const formatDay = (date: string) => `${date.slice(8, 10)}/${date.slice(5, 7)}`;

const formatCompactCurrency = (value: number) =>
  value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
    notation: 'compact',
    maximumFractionDigits: 1,
  });

const formatBrl = (value: number) => formatMoney(money(Math.round(value * 100)));

type TooltipPayload = Array<{
  dataKey?: string | number;
  value?: number | string;
  color?: string;
}>;

const RevenueTooltip = ({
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
    <div className="border-border/50 bg-background grid min-w-36 gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs shadow-xl">
      <p className="font-medium">{formatDay(String(label))}</p>

      {payload.map((item) => {
        const current = item.dataKey === 'atual';

        return (
          <div key={String(item.dataKey)} className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground flex items-center gap-1.5">
              <span className="size-2 rounded-[2px]" style={{ backgroundColor: item.color }} />
              {current ? 'Período atual' : 'Período anterior'}
            </span>
            <span className="font-mono font-medium tabular-nums">
              {formatBrl(Number(item.value ?? 0))}
            </span>
          </div>
        );
      })}
    </div>
  );
};

const RevenueChart = ({ data }: { data: RevenueChartPoint[] }) => {
  const chartData = data.map((point) => ({
    date: point.date,
    atual: moneyToMajorUnits({ amount: point.currentCents, currency: 'BRL' }),
    anterior: moneyToMajorUnits({ amount: point.previousCents, currency: 'BRL' }),
  }));

  return (
    <ChartContainer config={chartConfig} className="aspect-auto h-64 w-full">
      <AreaChart data={chartData} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id="fillAtual" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="var(--color-atual)" stopOpacity={0.35} />
            <stop offset="95%" stopColor="var(--color-atual)" stopOpacity={0.02} />
          </linearGradient>
        </defs>

        <CartesianGrid vertical={false} />

        <XAxis
          dataKey="date"
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          minTickGap={24}
          tickFormatter={formatDay}
        />
        <YAxis
          tickLine={false}
          axisLine={false}
          tickMargin={8}
          width={64}
          tickFormatter={formatCompactCurrency}
        />

        <Tooltip content={<RevenueTooltip />} cursor={false} />
        <ChartLegend content={<ChartLegendContent />} />

        <Area
          type="monotone"
          dataKey="anterior"
          stroke="var(--color-anterior)"
          strokeWidth={1.5}
          strokeDasharray="4 4"
          fill="transparent"
          dot={false}
        />
        <Area
          type="monotone"
          dataKey="atual"
          stroke="var(--color-atual)"
          strokeWidth={2}
          fill="url(#fillAtual)"
          dot={false}
        />
      </AreaChart>
    </ChartContainer>
  );
};

export default RevenueChart;
