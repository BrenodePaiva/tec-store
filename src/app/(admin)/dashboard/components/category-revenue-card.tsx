import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { CategoryRevenue } from '@/modules/analytics/domain';
import { formatMoney, money } from '@/shared/domain/money';

import CategoryRevenueChart from './category-revenue-chart';

const CategoryRevenueCard = ({
  categories,
  totalRevenueCents,
}: {
  categories: CategoryRevenue[];
  totalRevenueCents: number;
}) => {
  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Receita por categoria</CardTitle>
        <CardDescription>Participação de cada categoria no período.</CardDescription>
      </CardHeader>

      <CardContent>
        {categories.length === 0 ? (
          <p className="text-muted-foreground py-10 text-center text-sm">Sem receita no período.</p>
        ) : (
          <>
            <CategoryRevenueChart data={categories} />

            <p className="text-muted-foreground mt-2 text-xs">
              Total:{' '}
              <span className="text-foreground font-medium">
                {formatMoney(money(totalRevenueCents))}
              </span>
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
};

export default CategoryRevenueCard;
