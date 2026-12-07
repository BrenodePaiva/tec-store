'use client';

import { useState, useTransition } from 'react';

import { useRouter } from 'next/navigation';

import { Loader2Icon, Trash2Icon, TriangleAlertIcon } from 'lucide-react';

import { deleteReviewAsAdmin } from '@/actions/admin-reviews';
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

type DeleteReviewDialogProps = {
  reviewId: string;
  authorName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const DeleteReviewDialog = ({
  reviewId,
  authorName,
  open,
  onOpenChange,
}: DeleteReviewDialogProps) => {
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
      const result = await deleteReviewAsAdmin({ reviewId });

      if (!result.success) {
        setError(result.message);
        return;
      }

      toast.add({
        title: 'Avaliação excluída',
        description: 'A avaliação foi removida permanentemente.',
        type: 'success',
        timeout: 3000,
      });

      onOpenChange(false);
      router.refresh();
    });
  };

  return (
    <AlertDialog open={open} onOpenChange={handleOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogMedia className="bg-destructive/10 text-destructive">
            <TriangleAlertIcon />
          </AlertDialogMedia>

          <AlertDialogTitle>Excluir avaliação</AlertDialogTitle>

          <AlertDialogDescription>
            Tem certeza que deseja excluir a avaliação de <strong>{authorName}</strong>? Esta ação
            não pode ser desfeita.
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

export default DeleteReviewDialog;
