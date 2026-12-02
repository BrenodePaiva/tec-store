'use client';

import { useState } from 'react';

import { MoreHorizontalIcon, PencilIcon, Trash2Icon } from 'lucide-react';

import DeleteCategoryDialog from '@/app/(admin)/dashboard/categories/components/delete-category-dialog';
import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

import { type EditableCategory } from './category-form';
import UpsertCategoryDialog from './upsert-category-dialog';

type CategoryRowActionsProps = {
  category: EditableCategory;
  productCount: number;
};

const CategoryRowActions = ({ category, productCount }: CategoryRowActionsProps) => {
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
          aria-label="Ações da categoria"
        >
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem onClick={() => setEditOpen(true)}>
            <PencilIcon />
            Editar
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2Icon />
            Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <UpsertCategoryDialog category={category} open={editOpen} onOpenChange={setEditOpen} />

      <DeleteCategoryDialog
        category={category}
        productCount={productCount}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />
    </>
  );
};

export default CategoryRowActions;
