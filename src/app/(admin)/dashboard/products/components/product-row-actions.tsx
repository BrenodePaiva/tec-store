'use client';

import { useState } from 'react';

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

import { type CategoryOption, type EditableProduct } from './product-form';
import UpsertProductDialog from './upsert-product-dialog';

type ProductRowActionsProps = {
  product: EditableProduct;
  categories: CategoryOption[];
};

const ProductRowActions = ({ product, categories }: ProductRowActionsProps) => {
  const [editOpen, setEditOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
          aria-label="Ações do produto"
        >
          <MoreHorizontalIcon />
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuItem
            render={<Link href={`/product/${product.slug}`} target="_blank" rel="noreferrer" />}
          >
            <ExternalLinkIcon />
            Ver na loja
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem onClick={() => setEditOpen(true)}>
            <PencilIcon />
            Editar
          </DropdownMenuItem>

          <DropdownMenuItem disabled variant="destructive">
            <Trash2Icon />
            Excluir
            <DropdownMenuShortcut>Em breve</DropdownMenuShortcut>
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <UpsertProductDialog
        categories={categories}
        product={product}
        open={editOpen}
        onOpenChange={setEditOpen}
      />
    </>
  );
};

export default ProductRowActions;
