'use client';

import { useActionState, useCallback, useId, useState, useTransition } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import {
  BadgeCheckIcon,
  Loader2Icon,
  LogInIcon,
  PenLineIcon,
  ShieldAlertIcon,
  Trash2Icon,
  TriangleAlertIcon,
} from 'lucide-react';

import { deleteReview, saveReview, type ReviewFormState } from '@/actions/reviews';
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
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { StarRating, StarRatingInput } from '@/components/ui/star-rating';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import { signIn } from '@/lib/auth-client';
import { cn } from '@/lib/utils';
import { formatRatingAverage, type ProductReview } from '@/modules/reviews/domain';

import { formatReviewDate } from './reviews-utils';

const initialState: ReviewFormState = { status: 'idle' };

type ReviewComposerProps = {
  productId: string;
  productSlug: string;
  isAuthenticated: boolean;
  hasPurchased: boolean;
  review: ProductReview | null;
};

const ReviewComposer = ({
  productId,
  productSlug,
  isAuthenticated,
  hasPurchased,
  review,
}: ReviewComposerProps) => {
  const router = useRouter();
  const formId = useId();
  const titleId = `${formId}-title`;
  const commentId = `${formId}-comment`;

  const [isEditing, setIsEditing] = useState(false);
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [title, setTitle] = useState(review?.title ?? '');
  const [comment, setComment] = useState(review?.comment ?? '');
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isDeletePending, startDeleteTransition] = useTransition();

  const submitAction = useCallback(
    async (prevState: ReviewFormState, formData: FormData) => {
      const nextState = await saveReview(prevState, formData);

      if (nextState.status === 'success') {
        toast.add({
          title: review ? 'Avaliação atualizada' : 'Avaliação publicada',
          description: 'Obrigado por compartilhar sua experiência com outros clientes.',
          type: 'success',
          timeout: 3000,
        });

        setIsEditing(false);
        router.refresh();
      }

      return nextState;
    },
    [review, router],
  );

  const [state, formAction, isPending] = useActionState(submitAction, initialState);

  const handleLogin = () => {
    void signIn.social({
      provider: 'google',
      callbackURL: `/product/${productSlug}#avaliacoes`,
    });
  };

  const handleDelete = () => {
    if (!review) {
      return;
    }

    startDeleteTransition(async () => {
      const result = await deleteReview({ reviewId: review.id });

      if (!result.success) {
        toast.add({
          title: 'Não foi possível excluir a avaliação',
          description: result.message,
          type: 'error',
          timeout: 4000,
        });
        return;
      }

      toast.add({
        title: 'Avaliação excluída',
        description: 'Sua avaliação foi removida do produto.',
        type: 'success',
        timeout: 3000,
      });

      setIsDeleteOpen(false);
      setIsEditing(false);
      router.refresh();
    });
  };

  if (!isAuthenticated) {
    return (
      <Card className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h3 className="text-base font-semibold">Comprou este produto?</h3>
          <p className="text-muted-foreground text-sm">
            Entre com sua conta para avaliar e ajudar outros clientes.
          </p>
        </div>

        <Button type="button" onClick={handleLogin}>
          <LogInIcon />
          Entrar para avaliar
        </Button>
      </Card>
    );
  }

  if (!hasPurchased) {
    return (
      <Card className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h3 className="text-base font-semibold">Avaliações de quem comprou</h3>
          <p className="text-muted-foreground text-sm">
            Somente clientes com um pedido pago deste produto podem avaliar.
          </p>
        </div>

        <Link href="/orders" className={cn(buttonVariants({ variant: 'outline' }), 'shrink-0')}>
          Ver meus pedidos
        </Link>
      </Card>
    );
  }

  if (review && !isEditing) {
    return (
      <Card className="flex flex-col gap-4 p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <span className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-semibold">Sua avaliação</h3>
              <Badge variant="secondary" className="gap-1">
                <BadgeCheckIcon aria-hidden="true" />
                Compra verificada
              </Badge>
              {review.status === 'HIDDEN' && (
                <Badge variant="destructive" className="gap-1">
                  <ShieldAlertIcon aria-hidden="true" />
                  Oculta pela moderação
                </Badge>
              )}
            </span>
            <span className="text-muted-foreground text-xs">
              Publicada em {formatReviewDate(review.createdAt)}
            </span>
          </div>

          <div className="flex items-center gap-1">
            <Button type="button" variant="ghost" size="sm" onClick={() => setIsEditing(true)}>
              <PenLineIcon />
              Editar
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="text-destructive hover:text-destructive"
              onClick={() => setIsDeleteOpen(true)}
            >
              <Trash2Icon />
              Excluir
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <StarRating value={review.rating} size="md" />
          <span className="text-muted-foreground text-sm">
            Nota {formatRatingAverage(review.rating)}
          </span>
        </div>

        <div className="flex flex-col gap-2">
          {review.title && <p className="text-sm font-semibold">{review.title}</p>}
          <p className="text-muted-foreground text-sm leading-relaxed whitespace-pre-line">
            {review.comment}
          </p>
        </div>

        {review.status === 'HIDDEN' && (
          <p className="text-muted-foreground text-xs">
            Esta avaliação está oculta na página pública. A loja pode publicá-la novamente após
            revisar o conteúdo.
          </p>
        )}

        <AlertDialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogMedia className="bg-destructive/10 text-destructive">
                <TriangleAlertIcon />
              </AlertDialogMedia>

              <AlertDialogTitle>Excluir avaliação</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza que deseja excluir sua avaliação? Esta ação não pode ser desfeita.
              </AlertDialogDescription>
            </AlertDialogHeader>

            <AlertDialogFooter>
              <AlertDialogCancel disabled={isDeletePending}>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={isDeletePending}
                onClick={handleDelete}
              >
                {isDeletePending ? <Loader2Icon className="animate-spin" /> : <Trash2Icon />}
                {isDeletePending ? 'Excluindo…' : 'Excluir'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Card>
    );
  }

  return (
    <Card className="flex flex-col gap-4 p-5">
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-semibold">
          {review ? 'Editar sua avaliação' : 'Avalie este produto'}
        </h3>
        <p className="text-muted-foreground text-sm">
          Conte o que você achou do produto. Sua opinião ajuda outros clientes.
        </p>
      </div>

      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="productId" value={productId} />

        <div className="flex flex-col gap-2">
          <Label>Sua nota</Label>
          <StarRatingInput value={rating} onChange={setRating} />
          {state.fieldErrors?.rating && (
            <p className="text-destructive text-xs" role="alert">
              {state.fieldErrors.rating}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={titleId}>Título (opcional)</Label>
          <Input
            id={titleId}
            name="title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            maxLength={80}
            placeholder="Ex.: Excelente custo-benefício"
            aria-invalid={state.fieldErrors?.title ? true : undefined}
          />
          {state.fieldErrors?.title && (
            <p className="text-destructive text-xs" role="alert">
              {state.fieldErrors.title}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor={commentId}>Seu comentário</Label>
            <span className="text-muted-foreground text-xs tabular-nums">
              {comment.length}/1000
            </span>
          </div>
          <Textarea
            id={commentId}
            name="comment"
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            minLength={10}
            maxLength={1000}
            rows={5}
            placeholder="Conte como foi sua experiência com o produto..."
            aria-invalid={state.fieldErrors?.comment ? true : undefined}
          />
          {state.fieldErrors?.comment && (
            <p className="text-destructive text-xs" role="alert">
              {state.fieldErrors.comment}
            </p>
          )}
        </div>

        {state.status === 'error' && state.message && (
          <p className="bg-destructive/10 text-destructive rounded-lg p-3 text-sm" role="alert">
            {state.message}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Button type="submit" disabled={isPending}>
            {isPending ? <Loader2Icon className="animate-spin" /> : <PenLineIcon />}
            {isPending ? 'Salvando…' : review ? 'Salvar alterações' : 'Publicar avaliação'}
          </Button>

          {review && (
            <Button
              type="button"
              variant="ghost"
              disabled={isPending}
              onClick={() => {
                setRating(review.rating);
                setTitle(review.title ?? '');
                setComment(review.comment);
                setIsEditing(false);
              }}
            >
              Cancelar
            </Button>
          )}
        </div>
      </form>
    </Card>
  );
};

export default ReviewComposer;
