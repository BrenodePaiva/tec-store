import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from 'lucide-react';

import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

type CategoryRowActionsProps = {
  id: string;
};

export function CategoryRowActions({ id }: CategoryRowActionsProps) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
        aria-label="Ações da categoria"
      >
        <MoreHorizontalIcon />
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem disabled>
          <PencilIcon />
          Editar
          <DropdownMenuShortcut>Em breve</DropdownMenuShortcut>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem disabled variant="destructive">
          <Trash2Icon />
          Excluir
          <DropdownMenuShortcut>Em breve</DropdownMenuShortcut>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
