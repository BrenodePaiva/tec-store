'use client';

import { useCallback, useMemo, useState, useTransition } from 'react';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { FilterXIcon, Loader2Icon, SearchIcon, XIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  createComboboxItems,
} from '@/components/ui/combobox';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

const STATUS_OPTIONS = [
  { value: '', label: 'Todos os status' },
  { value: 'PUBLISHED', label: 'Publicadas' },
  { value: 'HIDDEN', label: 'Ocultas' },
];

const RATING_OPTIONS = [
  { value: '', label: 'Todas as notas' },
  { value: '5', label: '5 estrelas' },
  { value: '4', label: '4 estrelas' },
  { value: '3', label: '3 estrelas' },
  { value: '2', label: '2 estrelas' },
  { value: '1', label: '1 estrela' },
];

const statusItems = createComboboxItems(STATUS_OPTIONS, {
  getValue: (option) => option.value,
  getLabel: (option) => option.label,
});

const ratingItems = createComboboxItems(RATING_OPTIONS, {
  getValue: (option) => option.value,
  getLabel: (option) => option.label,
});

const ReviewsFilters = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') ?? '');

  const statusValue = searchParams.get('status') ?? '';
  const ratingValue = searchParams.get('rating') ?? '';

  const hasFilters = !!(searchParams.get('q') || statusValue || ratingValue);

  const buildUrl = useCallback(
    (params: Record<string, string | undefined>) => {
      const urlParams = new URLSearchParams(searchParams.toString());

      for (const [key, value] of Object.entries(params)) {
        if (!value) {
          urlParams.delete(key);
        } else {
          urlParams.set(key, value);
        }
      }

      urlParams.delete('page');

      const query = urlParams.toString();

      return query ? `${pathname}?${query}` : pathname;
    },
    [pathname, searchParams],
  );

  const navigate = useCallback(
    (url: string) => {
      startTransition(() => {
        router.replace(url, { scroll: false });
      });
    },
    [router],
  );

  const handleSearchConfirm = useCallback(() => {
    navigate(buildUrl({ q: searchQuery.trim() || undefined }));
  }, [buildUrl, navigate, searchQuery]);

  const handleSearchKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        handleSearchConfirm();
      }
    },
    [handleSearchConfirm],
  );

  const handleSearchClear = useCallback(() => {
    setSearchQuery('');
    navigate(buildUrl({ q: undefined }));
  }, [buildUrl, navigate]);

  const handleStatusChange = useCallback(
    (value: string | null) => {
      navigate(buildUrl({ status: value || undefined }));
    },
    [buildUrl, navigate],
  );

  const handleRatingChange = useCallback(
    (value: string | null) => {
      navigate(buildUrl({ rating: value || undefined }));
    },
    [buildUrl, navigate],
  );

  const handleClearAll = useCallback(() => {
    setSearchQuery('');
    navigate(pathname);
  }, [navigate, pathname]);

  const statusOptions = useMemo(() => STATUS_OPTIONS, []);
  const ratingOptions = useMemo(() => RATING_OPTIONS, []);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1">
        <label htmlFor="search-reviews" className="sr-only">
          Buscar avaliações
        </label>
        <div className="relative">
          <div className="absolute top-0.5 left-1.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground hover:text-foreground"
              onClick={handleSearchConfirm}
              aria-label="Buscar"
            >
              <SearchIcon
                className={cn(
                  'text-muted-foreground pointer-events-none size-4 transition-colors',
                  isPending && 'opacity-0',
                )}
                aria-hidden="true"
              />
              {isPending && (
                <Loader2Icon
                  className="text-primary pointer-events-none absolute size-4 animate-spin"
                  aria-hidden="true"
                />
              )}
            </Button>
          </div>

          <Input
            id="search-reviews"
            type="search"
            placeholder="Buscar por produto, cliente, e-mail ou comentário…"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            onKeyDown={handleSearchKeyDown}
            className="px-9"
            autoComplete="off"
            disabled={isPending}
          />

          {searchQuery && (
            <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground hover:text-foreground"
                onClick={handleSearchClear}
                aria-label="Limpar busca"
              >
                <XIcon className="size-3.5" />
              </Button>
            </div>
          )}
        </div>
      </div>

      <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center sm:gap-3">
        <div className="w-full sm:w-44">
          <Combobox items={statusItems} value={statusValue} onValueChange={handleStatusChange}>
            <ComboboxInput
              placeholder="Todos os status"
              showClear={!!statusValue}
              disabled={isPending}
              className="w-full"
            />
            <ComboboxContent>
              <ComboboxList>
                {statusOptions.map((option) => (
                  <ComboboxItem key={option.value || 'all'} value={option.value}>
                    {option.label}
                  </ComboboxItem>
                ))}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>

        <div className="w-full sm:w-40">
          <Combobox items={ratingItems} value={ratingValue} onValueChange={handleRatingChange}>
            <ComboboxInput
              placeholder="Todas as notas"
              showClear={!!ratingValue}
              disabled={isPending}
              className="w-full"
            />
            <ComboboxContent>
              <ComboboxList>
                {ratingOptions.map((option) => (
                  <ComboboxItem key={option.value || 'all'} value={option.value}>
                    {option.label}
                  </ComboboxItem>
                ))}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>

        {hasFilters && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="gap-1.5"
            onClick={handleClearAll}
            disabled={isPending}
          >
            <FilterXIcon className="size-3.5" />
            Limpar filtros
          </Button>
        )}
      </div>
    </div>
  );
};

export default ReviewsFilters;
