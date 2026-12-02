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

import CategoryForm, { type EditableCategory } from './category-form';

type UpsertCategoryDialogProps = {
  /** When provided, the dialog edits this category. Otherwise it creates a new one. */
  category?: EditableCategory;
  /** Controlled open state. Omit to let the dialog manage it (create mode). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Custom trigger. Defaults to the "Adicionar" button in create mode. */
  trigger?: React.ReactElement;
};

const UpsertCategoryDialog = ({
  category,
  open: controlledOpen,
  onOpenChange,
  trigger,
}: UpsertCategoryDialogProps) => {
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

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      setOpen(nextOpen);
    },
    [setOpen],
  );

  const createTrigger = trigger ?? (
    <Button type="button">
      <PlusIcon />
      Adicionar
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!category && <DialogTrigger render={createTrigger} />}

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{category ? 'Editar categoria' : 'Nova categoria'}</DialogTitle>
          <DialogDescription>
            {category
              ? 'Atualize os dados da categoria selecionada.'
              : 'Cadastre uma categoria para organizar os produtos da loja.'}
          </DialogDescription>
        </DialogHeader>

        <CategoryForm category={category} onSuccess={handleSuccess} />
      </DialogContent>
    </Dialog>
  );
};

export default UpsertCategoryDialog;
