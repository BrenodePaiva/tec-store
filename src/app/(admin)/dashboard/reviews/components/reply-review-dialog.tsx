'use client';

import { useActionState, useCallback, useId, useState, useTransition } from 'react';

import { useRouter } from 'next/navigation';

import { Loader2Icon, MessageSquareIcon, Trash2Icon } from 'lucide-react';

import {
  deleteStoreReply,
  saveStoreReply,
  type StoreReplyFormState,
} from '@/actions/admin-reviews';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import type { StoreReply } from '@/modules/reviews/domain';

const initialState: StoreReplyFormState = { status: 'idle' };

type ReplyReviewFormProps = {
  reviewId: string;
  reply: StoreReply | null;
  onClose: () => void;
};

const ReplyReviewForm = ({ reviewId, reply, onClose }: ReplyReviewFormProps) => {
  const router = useRouter();
  const textareaId = useId();
  const [content, setContent] = useState(reply?.content ?? '');
  const [isDeleting, startDeleteTransition] = useTransition();

  const submitAction = useCallback(
    async (prevState: StoreReplyFormState, formData: FormData) => {
      const nextState = await saveStoreReply(prevState, formData);

      if (nextState.status === 'success') {
        toast.add({
          title: reply ? 'Resposta atualizada' : 'Resposta publicada',
          description: 'A resposta da loja já está visível na avaliação.',
          type: 'success',
          timeout: 3000,
        });

        onClose();
        router.refresh();
      }

      return nextState;
    },
    [onClose, reply, router],
  );

  const [state, formAction, isPending] = useActionState(submitAction, initialState);

  const handleDelete = () => {
    if (isDeleting) {
      return;
    }

    startDeleteTransition(async () => {
      const result = await deleteStoreReply({ reviewId });

      if (!result.success) {
        toast.add({
          title: 'Não foi possível remover a resposta',
          description: result.message,
          type: 'error',
          timeout: 4000,
        });
        return;
      }

      toast.add({
        title: 'Resposta removida',
        description: 'A resposta da loja foi removida desta avaliação.',
        type: 'success',
        timeout: 3000,
      });

      onClose();
      router.refresh();
    });
  };

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="reviewId" value={reviewId} />

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <Label htmlFor={textareaId}>Resposta da loja</Label>
          <span className="text-muted-foreground text-xs tabular-nums">{content.length}/1000</span>
        </div>
        <Textarea
          id={textareaId}
          name="content"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          minLength={2}
          maxLength={1000}
          rows={4}
          placeholder="Escreva uma resposta pública e cordial ao cliente..."
          aria-invalid={state.fieldErrors?.content ? true : undefined}
        />
        {state.fieldErrors?.content && (
          <p className="text-destructive text-xs" role="alert">
            {state.fieldErrors.content}
          </p>
        )}
      </div>

      {state.status === 'error' && state.message && (
        <p className="bg-destructive/10 text-destructive rounded-lg p-3 text-sm" role="alert">
          {state.message}
        </p>
      )}

      <DialogFooter className="mt-1">
        {reply && (
          <Button
            type="button"
            variant="destructive"
            className="sm:mr-auto"
            disabled={isPending || isDeleting}
            onClick={handleDelete}
          >
            {isDeleting ? <Loader2Icon className="animate-spin" /> : <Trash2Icon />}
            {isDeleting ? 'Removendo…' : 'Remover resposta'}
          </Button>
        )}

        <Button type="button" variant="outline" onClick={onClose}>
          Cancelar
        </Button>

        <Button type="submit" disabled={isPending}>
          {isPending ? <Loader2Icon className="animate-spin" /> : <MessageSquareIcon />}
          {isPending ? 'Salvando…' : reply ? 'Salvar alterações' : 'Publicar resposta'}
        </Button>
      </DialogFooter>
    </form>
  );
};

type ReplyReviewDialogProps = {
  reviewId: string;
  authorName: string;
  comment: string;
  reply: StoreReply | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const ReplyReviewDialog = ({
  reviewId,
  authorName,
  comment,
  reply,
  open,
  onOpenChange,
}: ReplyReviewDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Responder avaliação</DialogTitle>
          <DialogDescription>
            Sua resposta será exibida publicamente abaixo da avaliação de {authorName}.
          </DialogDescription>
        </DialogHeader>

        <div className="bg-muted/60 flex flex-col gap-1 rounded-lg p-3">
          <span className="text-xs font-semibold">{authorName}</span>
          <p className="text-muted-foreground line-clamp-4 text-sm whitespace-pre-line">
            {comment}
          </p>
        </div>

        {open && (
          <ReplyReviewForm reviewId={reviewId} reply={reply} onClose={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
};

export default ReplyReviewDialog;
