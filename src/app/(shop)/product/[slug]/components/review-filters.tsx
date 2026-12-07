'use client';

import { useTransition } from 'react';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { Loader2Icon } from 'lucide-react';

import { Button } from '@/components/ui/button';

const SORT_OPTIONS = [
  { value: 'recent', label: 'Mais recentes' },
  { value: 'helpful', label: 'Mais úteis' },
  { value: 'highest', label: 'Maior nota' },
  { value: 'lowest', label: 'Menor nota' },
] as const;

const RATING_OPTIONS = [
  { value: '', label: 'Todas as notas' },
  { value: '5', label: '5 estrelas' },
  { value: '4', label: '4 estrelas' },
  { value: '3', label: '3 estrelas' },
  { value: '2', label: '2 estrelas' },
  { value: '1', label: '1 estrela' },
] as const;

const ReviewFilters = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();

  const currentSort = searchParams.get('sort') ?? 'recent';
  const currentRating = searchParams.get('rating') ?? '';
  const hasFilters = currentSort !== 'recent' || currentRating !== '';

  const navigate = (next: { sort?: string; rating?: string }) => {
    const params = new URLSearchParams(searchParams.toString());

    const sort = next.sort ?? currentSort;
    const rating = next.rating ?? currentRating;

    if (sort === 'recent') {
      params.delete('sort');
    } else {
      params.set('sort', sort);
    }

    if (rating) {
      params.set('rating', rating);
    } else {
      params.delete('rating');
    }

    params.delete('page');

    const query = params.toString();
    const hash = '#avaliacoes';

    startTransition(() => {
      router.replace(`${pathname}${query ? `?${query}` : ''}${hash}`, { scroll: false });
    });
  };

  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="review-sort" className="sr-only">
          Ordenar avaliações
        </label>
        <select
          id="review-sort"
          value={currentSort}
          onChange={(event) => navigate({ sort: event.target.value })}
          className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-8 rounded-lg border px-2.5 text-sm outline-none focus-visible:ring-3"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <label htmlFor="review-rating" className="sr-only">
          Filtrar por nota
        </label>
        <select
          id="review-rating"
          value={currentRating}
          onChange={(event) => navigate({ rating: event.target.value })}
          className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-8 rounded-lg border px-2.5 text-sm outline-none focus-visible:ring-3"
        >
          {RATING_OPTIONS.map((option) => (
            <option key={option.value || 'all'} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        {hasFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => navigate({ sort: 'recent', rating: '' })}
          >
            Limpar filtros
          </Button>
        )}
      </div>

      {isPending && (
        <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
          <Loader2Icon className="size-3 animate-spin" aria-hidden="true" />
          Atualizando...
        </span>
      )}
    </div>
  );
};

export default ReviewFilters;
