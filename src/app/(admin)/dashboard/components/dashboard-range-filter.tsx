import Link from 'next/link';

import { cn } from 'cn';

import { buttonVariants } from '@/components/ui/button';
import type { RangePreset } from '@/modules/analytics/domain';

const PRESETS: Array<{ value: RangePreset; label: string }> = [
  { value: '7d', label: '7 dias' },
  { value: '30d', label: '30 dias' },
  { value: '90d', label: '90 dias' },
  { value: 'current-month', label: 'Mês atual' },
  { value: 'previous-month', label: 'Mês anterior' },
];

const DashboardRangeFilter = ({ value }: { value: RangePreset }) => {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filtrar período">
      {PRESETS.map((preset) => {
        const active = preset.value === value;

        return (
          <Link
            key={preset.value}
            href={`/dashboard?range=${preset.value}`}
            aria-current={active ? 'page' : undefined}
            className={cn(
              buttonVariants({ variant: active ? 'default' : 'outline', size: 'sm' }),
              'aria-[current=page]:ring-ring/30 aria-[current=page]:ring-1',
            )}
          >
            {preset.label}
          </Link>
        );
      })}
    </div>
  );
};

export default DashboardRangeFilter;
