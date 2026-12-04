'use client';

import { useCallback, useState } from 'react';

import { useRouter } from 'next/navigation';

import { PlusIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

import ProductForm, { type CategoryOption, type EditableProduct } from './product-form';

type UpsertProductDialogProps = {
  categories: CategoryOption[];
  /** When provided, the dialog edits this product. Otherwise it creates a new one. */
  product?: EditableProduct;
  /** Controlled open state. Omit to let the dialog manage it (create mode). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Custom trigger. Defaults to the "Adicionar" button in create mode. */
  trigger?: React.ReactElement;
};

const UpsertProductDialog = ({
  categories,
  product,
  open: controlledOpen,
  onOpenChange,
  trigger,
}: UpsertProductDialogProps) => {
  const router = useRouter();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);

  const open = controlledOpen ?? uncontrolledOpen;

  const setOpen = useCallback(
    (nextOpen: boolean) => {
      if (onOpenChange) {
        onOpenChange(nextOpen);
      } else {
        setUncontrolledOpen(nextOpen);
      }
    },
    [onOpenChange],
  );

  const handleSuccess = useCallback(() => {
    setOpen(false);
    router.refresh();
  }, [router, setOpen]);

  const createTrigger = trigger ?? (
    <Button type="button">
      <PlusIcon />
      Adicionar
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!product && <DialogTrigger render={createTrigger} />}

      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{product ? 'Editar produto' : 'Novo produto'}</DialogTitle>
          <DialogDescription>
            {product
              ? 'Atualize os dados do produto selecionado.'
              : 'Cadastre um produto com preço, estoque, categoria e galeria de imagens.'}
          </DialogDescription>
        </DialogHeader>

        <ProductForm categories={categories} product={product} onSuccess={handleSuccess} />
      </DialogContent>
    </Dialog>
  );
};

export default UpsertProductDialog;
