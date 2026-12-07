import Link from 'next/link';

import { MessageSquareIcon } from 'lucide-react';

import ReviewRowActions from '@/app/(admin)/dashboard/reviews/components/review-row-actions';
import { Badge } from '@/components/ui/badge';
import { StarRating } from '@/components/ui/star-rating';
import { TableCell, TableRow } from '@/components/ui/table';
import type { AdminReview } from '@/modules/reviews/domain';

const dateFormatter = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'short' });

const ReviewRow = ({ review }: { review: AdminReview }) => {
  const isPublished = review.status === 'PUBLISHED';

  return (
    <TableRow>
      <TableCell className="max-w-md whitespace-normal">
        <div className="flex flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <StarRating value={review.rating} size="sm" />
            {review.title && <span className="truncate text-sm font-medium">{review.title}</span>}
          </div>

          <p className="text-muted-foreground line-clamp-2 text-xs leading-relaxed whitespace-pre-line">
            {review.comment}
          </p>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/product/${review.product.slug}#avaliacoes`}
              target="_blank"
              rel="noreferrer"
              className="text-primary w-fit truncate text-xs hover:underline"
            >
              {review.product.name}
            </Link>

            {review.reply && (
              <Badge variant="secondary" className="gap-1">
                <MessageSquareIcon aria-hidden="true" />
                Com resposta
              </Badge>
            )}
          </div>
        </div>
      </TableCell>

      <TableCell className="hidden max-w-56 whitespace-normal md:table-cell">
        <div className="flex flex-col">
          <span className="truncate text-sm font-medium">{review.author.name}</span>
          <span className="text-muted-foreground truncate text-xs">{review.email}</span>
        </div>
      </TableCell>

      <TableCell className="text-muted-foreground hidden text-xs sm:table-cell">
        {dateFormatter.format(review.createdAt)}
      </TableCell>

      <TableCell>
        <Badge variant={isPublished ? 'secondary' : 'outline'}>
          {isPublished ? 'Publicada' : 'Oculta'}
        </Badge>
      </TableCell>

      <TableCell className="w-10">
        <ReviewRowActions review={review} />
      </TableCell>
    </TableRow>
  );
};

export default ReviewRow;
