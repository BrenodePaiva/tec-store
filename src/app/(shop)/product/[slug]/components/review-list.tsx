'use client';

import { useState, useTransition } from 'react';

import { useRouter } from 'next/navigation';

import { BadgeCheckIcon, Loader2Icon, MessageSquareIcon, ThumbsUpIcon } from 'lucide-react';

import { toggleHelpfulReview } from '@/actions/reviews';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { StarRating } from '@/components/ui/star-rating';
import { toast } from '@/components/ui/toast';
import { signIn } from '@/lib/auth-client';
import type { ProductReview } from '@/modules/reviews/domain';

import { formatReviewDate, getInitials } from './reviews-utils';

type ReviewListProps = {
  reviews: ProductReview[];
  productSlug: string;
  currentUserId: string | null;
  helpfulReviewIds: string[];
};

type ReviewCardProps = {
  review: ProductReview;
  productSlug: string;
  currentUserId: string | null;
  isHelpful: boolean;
  onToggleHelpful: (reviewId: string) => void;
  isPending: boolean;
};

const ReviewCard = ({
  review,
  productSlug,
  currentUserId,
  isHelpful,
  onToggleHelpful,
  isPending,
}: ReviewCardProps) => {
  const isOwn = review.userId === currentUserId;
  const helpfulCount = review.helpfulCount;

  return (
    <Card className="gap-4 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <Avatar size="sm" aria-hidden="true">
          <AvatarImage src={review.author.image ?? undefined} alt="" />
          <AvatarFallback>{getInitials(review.author.name)}</AvatarFallback>
        </Avatar>

        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate text-sm font-semibold">{review.author.name}</span>
            {isOwn && <Badge variant="outline">Sua avaliação</Badge>}
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <StarRating value={review.rating} size="sm" />
            <span className="text-muted-foreground text-xs">
              {formatReviewDate(review.createdAt)}
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        {review.title && <h3 className="text-sm font-semibold">{review.title}</h3>}
        <p className="text-muted-foreground text-sm leading-relaxed whitespace-pre-line">
          {review.comment}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary" className="gap-1">
          <BadgeCheckIcon aria-hidden="true" />
          Compra verificada
        </Badge>

        {!isOwn && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={isPending}
            aria-pressed={isHelpful}
            onClick={() => {
              if (!currentUserId) {
                void signIn.social({
                  provider: 'google',
                  callbackURL: `/product/${productSlug}#avaliacoes`,
                });
                return;
              }

              onToggleHelpful(review.id);
            }}
          >
            {isPending ? (
              <Loader2Icon className="animate-spin" aria-hidden="true" />
            ) : (
              <ThumbsUpIcon className={isHelpful ? 'fill-current' : undefined} aria-hidden="true" />
            )}
            {isHelpful ? 'Útil' : 'Foi útil'}
            {helpfulCount > 0 && <span className="tabular-nums">({helpfulCount})</span>}
          </Button>
        )}
      </div>

      {review.reply && (
        <div className="bg-muted/60 border-primary mt-1 flex flex-col gap-1 rounded-lg border-l-2 p-3">
          <span className="flex items-center gap-1.5 text-xs font-semibold">
            <MessageSquareIcon className="size-3.5" aria-hidden="true" />
            Resposta da FSW Store
          </span>
          <p className="text-muted-foreground text-sm leading-relaxed whitespace-pre-line">
            {review.reply.content}
          </p>
        </div>
      )}
    </Card>
  );
};

const ReviewList = ({ reviews, productSlug, currentUserId, helpfulReviewIds }: ReviewListProps) => {
  const router = useRouter();
  const [votedIds, setVotedIds] = useState(() => new Set(helpfulReviewIds));
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const handleToggleHelpful = (reviewId: string) => {
    setPendingId(reviewId);

    startTransition(async () => {
      const result = await toggleHelpfulReview({ reviewId });

      setPendingId(null);

      if (!result.success) {
        toast.add({
          title: 'Não foi possível registrar o voto',
          description: result.message,
          type: 'error',
          timeout: 4000,
        });
        return;
      }

      setVotedIds((current) => {
        const next = new Set(current);

        if (result.helpful) {
          next.add(reviewId);
        } else {
          next.delete(reviewId);
        }

        return next;
      });

      router.refresh();
    });
  };

  return (
    <div className="flex flex-col gap-3">
      {reviews.map((review) => (
        <ReviewCard
          key={review.id}
          review={review}
          productSlug={productSlug}
          currentUserId={currentUserId}
          isHelpful={votedIds.has(review.id)}
          onToggleHelpful={handleToggleHelpful}
          isPending={pendingId === review.id}
        />
      ))}
    </div>
  );
};

export default ReviewList;
