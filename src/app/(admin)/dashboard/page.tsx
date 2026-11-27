import type { Metadata } from 'next';

import { PackageIcon, ShoppingBagIcon, TrendingUpIcon, UsersIcon } from 'lucide-react';

import { PageHeader } from '@/components/admin/page-header';
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';

export const metadata: Metadata = {
  title: 'Dashboard',
};

const stats = [
  { title: 'Vendas', icon: TrendingUpIcon, value: '—', hint: 'Aguardando dados' },
  { title: 'Pedidos', icon: ShoppingBagIcon, value: '—', hint: 'Aguardando dados' },
  { title: 'Produtos', icon: PackageIcon, value: '—', hint: 'Aguardando dados' },
  { title: 'Clientes', icon: UsersIcon, value: '—', hint: 'Aguardando dados' },
];

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Visão geral da loja e atalhos para o painel administrativo."
      />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <Card key={stat.title}>
              <CardHeader>
                <CardTitle className="text-muted-foreground text-sm font-medium">
                  {stat.title}
                </CardTitle>

                <CardAction>
                  <Icon className="text-muted-foreground size-4" />
                </CardAction>

                <CardDescription className="text-foreground text-2xl font-semibold">
                  {stat.value}
                </CardDescription>
              </CardHeader>

              <CardContent>
                <p className="text-muted-foreground text-xs">{stat.hint}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </>
  );
}
