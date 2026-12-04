'use client';

import { useState, useTransition } from 'react';

import { useRouter } from 'next/navigation';

import { Loader2Icon, Trash2Icon, TriangleAlertIcon } from 'lucide-react';

import { deleteProduct } from '@/actions/products';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from '@/components/ui/toast';

import { type EditableProduct } from './product-form';

type DeleteProductDialogProps = {
  product: EditableProduct;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const DeleteProductDialog = ({ product, open, onOpenChange }: DeleteProductDialogProps) => {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const handleOpenChange = (nextOpen: boolean) => {
    if (isPending) {
      return;
    }

    if (!nextOpen) {
      setError(null);
    }

    onOpenChange(nextOpen);
  };

  const handleConfirm = () => {
    if (isPending) {
      return;
    }

    setError(null);

    startTransition(async () => {
      try {
        const result = await deleteProduct(product.id);

        if (result.status === 'error') {
          setError(result.message);
          return;
        }

        toast.add({
          title: 'Produto excluído',
          description: result.warning ?? 'O produto e suas imagens foram removidos do catálogo.',
          type: result.warning ? 'warning' : 'success',
          timeout: result.warning ? 6000 : 3000,
        });

        onOpenChange(false);
        router.refresh();
      } catch {
        setError('Não foi possível excluir o produto. Tente novamente.');
      }
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive">
            <TriangleAlertIcon />
          </AlertDialogMedia>

          <AlertDialogTitle>Excluir produto</AlertDialogTitle>

          <AlertDialogDescription>
            Tem certeza que deseja excluir o produto <strong>{product.name}</strong>? Esta ação não
            pode ser desfeita. As imagens associadas também serão removidas e o produto será
            arquivado no Stripe.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {error && (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>

          <AlertDialogAction variant="destructive" onClick={handleConfirm} disabled={isPending}>
            {isPending ? <Loader2Icon className="animate-spin" /> : <Trash2Icon />}
            {isPending ? 'Excluindo…' : 'Excluir'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default DeleteProductDialog;
