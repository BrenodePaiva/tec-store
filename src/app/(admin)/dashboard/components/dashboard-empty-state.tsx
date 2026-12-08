import { BarChart3Icon, type LucideIcon } from 'lucide-react';

type DashboardEmptyStateProps = {
  title: string;
  description: string;
  icon?: LucideIcon;
};

const DashboardEmptyState = ({
  title,
  description,
  icon: Icon = BarChart3Icon,
}: DashboardEmptyStateProps) => {
  return (
    <div className="flex flex-col items-center justify-center gap-2 py-12 text-center">
      <Icon className="text-muted-foreground size-8" aria-hidden="true" />
      <p className="font-medium">{title}</p>
      <p className="text-muted-foreground max-w-sm text-sm">{description}</p>
    </div>
  );
};

export default DashboardEmptyState;
