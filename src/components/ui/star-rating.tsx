'use client';

import { Rating, RoundedStar } from '@smastrom/react-rating';

import { cn } from '@/lib/utils';
import {
  formatRatingAverage,
  ratingLabel,
  type Rating as RatingValue,
} from '@/modules/reviews/domain';

const DISPLAY_STYLES = {
  itemShapes: RoundedStar,
  activeFillColor: 'var(--rating)',
  activeStrokeColor: 'var(--rating)',
  inactiveFillColor: 'transparent',
  inactiveStrokeColor: 'var(--muted-foreground)',
  itemStrokeWidth: 1.5,
} as const;

const INPUT_STYLES = {
  ...DISPLAY_STYLES,
} as const;

const MAX_WIDTH = {
  sm: 80,
  md: 108,
  lg: 140,
} as const;

const ITEM_LABELS = ['1 estrela', '2 estrelas', '3 estrelas', '4 estrelas', '5 estrelas'];

type StarRatingProps = {
  value: number;
  count?: number;
  size?: keyof typeof MAX_WIDTH;
  showValue?: boolean;
  emptyLabel?: string;
  className?: string;
};

export function StarRating({
  value,
  count,
  size = 'sm',
  showValue = false,
  emptyLabel = 'Sem avaliações',
  className,
}: StarRatingProps) {
  const isEmpty = count === 0;
  const label = isEmpty
    ? 'Este produto ainda não possui avaliações'
    : `Nota média ${formatRatingAverage(value)} de 5`;

  return (
    <div className={cn('flex min-w-0 items-center gap-1.5', className)}>
      <Rating
        value={isEmpty ? 0 : value}
        readOnly
        halfFillMode="svg"
        items={5}
        itemStyles={DISPLAY_STYLES}
        style={{ maxWidth: MAX_WIDTH[size], width: '100%' }}
        invisibleLabel={label}
      />

      {isEmpty ? (
        <span className="text-muted-foreground text-xs">{emptyLabel}</span>
      ) : showValue ? (
        <span className="text-muted-foreground flex items-center gap-1 text-xs whitespace-nowrap">
          <span className="text-foreground font-semibold">{formatRatingAverage(value)}</span>
          {typeof count === 'number' && (
            <span>
              ({count} {count === 1 ? 'avaliação' : 'avaliações'})
            </span>
          )}
        </span>
      ) : null}
    </div>
  );
}

type StarRatingInputProps = {
  value: number;
  onChange: (value: number) => void;
  name?: string;
  className?: string;
};

export function StarRatingInput({
  value,
  onChange,
  name = 'rating',
  className,
}: StarRatingInputProps) {
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      <Rating
        value={value}
        onChange={onChange}
        items={5}
        isRequired
        itemStyles={INPUT_STYLES}
        style={{ maxWidth: 180, width: '100%' }}
        invisibleLabel="Avalie este produto"
        invisibleItemLabels={ITEM_LABELS}
        transition="zoom"
      />
      <input type="hidden" name={name} value={value} />

      {value > 0 && (
        <span className="text-muted-foreground text-xs">{ratingLabel(value as RatingValue)}</span>
      )}
    </div>
  );
}
