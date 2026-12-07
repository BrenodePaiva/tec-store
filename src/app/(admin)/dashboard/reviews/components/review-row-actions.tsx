'use client';

import { useState, useTransition } from 'react';

import Link from 'next/link';
import { useRouter } from 'next/navigation';

import {
  ExternalLinkIcon,
  EyeIcon,
  EyeOffIcon,
  Loader2Icon,
  MessageSquareIcon,
  MoreHorizontalIcon,
  Trash2Icon,
} from 'lucide-react';

import { setReviewVisibility } from '@/actions/admin-reviews';
import DeleteReviewDialog from '@/app/(admin)/dashboard/reviews/components/delete-review-dialog';
import ReplyReviewDialog from '@/app/(admin)/dashboard/reviews/components/reply-review-dialog';
import { buttonVariants } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from '@/components/ui/toast';
import type { AdminReview } from '@/modules/reviews/domain';

type ReviewRowActionsProps = {
  review: AdminReview;
};

const ReviewRowActions = ({ review }: ReviewRowActionsProps) => {
  const router = useRouter();
  const [replyOpen, setReplyOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const isPublished = review.status === 'PUBLISHED';

  const handleToggleVisibility = () => {
    startTransition(async () => {
      const result = await setReviewVisibility({
        reviewId: review.id,
        status: isPublished ? 'HIDDEN' : 'PUBLISHED',
      });

      if (!result.success) {
        toast.add({
          title: 'Não foi possível atualizar a avaliação',
          description: result.message,
          type: 'error',
          timeout: 4000,
        });
        return;
      }

      toast.add({
        title: isPublished ? 'Avaliação ocultada' : 'Avaliação publicada',
        description: isPublished
          ? 'A avaliação não aparece mais na página do produto.'
          : 'A avaliação já está visível na página do produto.',
        type: 'success',
        timeout: 3000,
      });

      router.refresh();
    });
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          className={buttonVariants({ variant: 'ghost', size: 'icon-sm' })}
          aria-label="Ações da avaliação"
          disabled={isPending}
        >
          {isPending ? <Loader2Icon className="animate-spin" /> : <MoreHorizontalIcon />}
        </DropdownMenuTrigger>

        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem
            render={
              <Link
                href={`/product/${review.product.slug}#avaliacoes`}
                target="_blank"
                rel="noreferrer"
              />
            }
          >
            <ExternalLinkIcon />
            Ver na loja
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem onClick={() => setReplyOpen(true)}>
            <MessageSquareIcon />
            {review.reply ? 'Editar resposta' : 'Responder'}
          </DropdownMenuItem>

          <DropdownMenuItem onClick={handleToggleVisibility}>
            {isPublished ? <EyeOffIcon /> : <EyeIcon />}
            {isPublished ? 'Ocultar' : 'Publicar'}
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem variant="destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2Icon />
            Excluir
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ReplyReviewDialog
        reviewId={review.id}
        authorName={review.author.name}
        comment={review.comment}
        reply={review.reply}
        open={replyOpen}
        onOpenChange={setReplyOpen}
      />

      <DeleteReviewDialog
        reviewId={review.id}
        authorName={review.author.name}
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
      />
    </>
  );
};

export default ReviewRowActions;
