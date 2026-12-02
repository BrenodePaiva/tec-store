'use client';

import { useState, useTransition } from 'react';

import { useRouter } from 'next/navigation';

import { Loader2Icon, Trash2Icon, TriangleAlertIcon } from 'lucide-react';

import { deleteCategory } from '@/actions/categories';
import type { EditableCategory } from '@/app/(admin)/dashboard/categories/components/upsert-category-dialog';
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

type DeleteCategoryDialogProps = {
  category: EditableCategory;
  productCount: number;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function DeleteCategoryDialog({
  category,
  productCount,
  open,
  onOpenChange,
}: DeleteCategoryDialogProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const hasProducts = productCount > 0;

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
    if (hasProducts || isPending) {
      return;
    }

    setError(null);

    startTransition(async () => {
      try {
        const result = await deleteCategory(category.id);

        if (result.status === 'error') {
          setError(result.message);
          return;
        }

        const imageCleanupFailed = result.imageCleanup === 'failed';

        toast.add({
          title: 'Categoria excluída',
          description: imageCleanupFailed
            ? 'A categoria foi removida, mas a imagem não pôde ser excluída do storage.'
            : 'A categoria e sua imagem foram removidas.',
          type: imageCleanupFailed ? 'warning' : 'success',
          timeout: imageCleanupFailed ? 6000 : 3000,
        });

        onOpenChange(false);
        router.refresh();
      } catch {
        setError('Não foi possível excluir a categoria. Tente novamente.');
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

          <AlertDialogTitle>Excluir categoria</AlertDialogTitle>

          <AlertDialogDescription>
            Tem certeza que deseja excluir a categoria <strong>{category.name}</strong>? Esta ação
            não pode ser desfeita e a imagem associada também será removida.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {hasProducts && (
          <p role="alert" className="text-destructive text-sm">
            Esta categoria possui {productCount} produto(s) vinculado(s). Remova ou mova os produtos
            antes de excluir.
          </p>
        )}

        {error && (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>

          <AlertDialogAction
            variant="destructive"
            onClick={handleConfirm}
            disabled={hasProducts || isPending}
          >
            {isPending ? <Loader2Icon className="animate-spin" /> : <Trash2Icon />}
            {isPending ? 'Excluindo…' : 'Excluir'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
