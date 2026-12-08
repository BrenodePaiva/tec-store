import { FlaskConicalIcon } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

const DemoDataBadge = () => {
  return (
    <Badge
      variant="outline"
      className="gap-1.5"
      title="Pedidos criados por npm run seed:demo também entram nos números."
    >
      <FlaskConicalIcon className="size-3.5" aria-hidden="true" />
      Inclui dados de demonstração
    </Badge>
  );
};

export default DemoDataBadge;
