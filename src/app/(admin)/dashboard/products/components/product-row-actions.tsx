import Link from 'next/link';

import { ExternalLinkIcon, MoreHorizontalIcon, PencilIcon, Trash2Icon } from 'lucide-react';

import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type ProductRowActionsProps = {
  slug: string;
};

const ProductRowActions = ({ slug }: ProductRowActionsProps) => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
        aria-label="Ações do produto"
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem
          render={<Link href={`/product/${slug}`} target="_blank" rel="noreferrer" />}
        >
          <ExternalLinkIcon />
          Ver na loja
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem disabled>
          <PencilIcon />
          Editar
          <DropdownMenuShortcut>Em breve</DropdownMenuShortcut>
        </DropdownMenuItem>

        <DropdownMenuItem disabled variant="destructive">
          <Trash2Icon />
          Excluir
          <DropdownMenuShortcut>Em breve</DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default ProductRowActions;
