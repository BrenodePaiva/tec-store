import { cn } from 'cn';
import { ArrowDownRightIcon, ArrowUpRightIcon, MinusIcon, type LucideIcon } from 'lucide-react';

import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

type KpiCardProps = {
  title: string;
  value: string;
  hint?: string;
  /** Relative change vs. the previous window; `null` when there is no base. */
  delta: number | null;
  icon?: LucideIcon;
  /** Raw series for the sparkline; each value is normalized independently. */
  sparkline?: number[];
};

const formatDelta = (value: number) =>
  `${value > 0 ? '+' : ''}${value.toLocaleString('pt-BR', {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  })}`;

const DeltaBadge = ({ delta }: { delta: number | null }) => {
  if (delta === null) {
    return (
      <span className="text-muted-foreground flex items-center gap-1 text-xs">
        <MinusIcon className="size-3.5" />
        Sem base de comparação
      </span>
    );
  }

  const positive = delta >= 0;
  const Icon = positive ? ArrowUpRightIcon : ArrowDownRightIcon;

  return (
    <span
      className={cn(
        'flex items-center gap-1 text-xs font-medium',
        positive ? 'text-emerald-600 dark:text-emerald-400' : 'text-destructive',
      )}
    >
      <Icon className="size-3.5" />
      {formatDelta(delta)}
    </span>
  );
};

const Sparkline = ({ values, className }: { values: number[]; className?: string }) => {
  if (values.length < 2) return null;

  const width = 100;
  const height = 32;
  const padding = 2;
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const step = (width - padding * 2) / (values.length - 1);

  const points = values
    .map((value, index) => {
      const x = padding + index * step;
      const y = height - padding - ((value - min) / span) * (height - padding * 2);

      return `${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className={className}
      preserveAspectRatio="none"
      aria-hidden="true"
      role="presentation"
    >
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
};

const KpiCard = ({ title, value, hint, delta, icon: Icon, sparkline }: KpiCardProps) => {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-muted-foreground text-sm font-medium">{title}</CardTitle>

        {Icon && (
          <CardAction>
            <Icon className="text-muted-foreground size-4" />
          </CardAction>
        )}

        <CardDescription className="text-foreground text-2xl font-semibold tabular-nums">
          {value}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <DeltaBadge delta={delta} />
          {hint && <p className="text-muted-foreground text-xs">{hint}</p>}
        </div>

        {sparkline && sparkline.length > 1 && (
          <Sparkline values={sparkline} className="text-chart-1 h-8 w-24 shrink-0" />
        )}
      </CardContent>
    </Card>
  );
};

export default KpiCard;
