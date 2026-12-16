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
import { statusLabels } from '@/modules/orders/domain';

const STATUS_OPTIONS = [
  { value: '', label: 'Todos os status' },
  ...Object.entries(statusLabels).map(([value, label]) => ({ value, label })),
];

const statusItems = createComboboxItems(STATUS_OPTIONS, {
  getValue: (option) => option.value,
  getLabel: (option) => option.label,
});

const OrdersFilters = () => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [isPending, startTransition] = useTransition();
  const [emailQuery, setEmailQuery] = useState(searchParams.get('email') ?? '');

  const statusValue = searchParams.get('status') ?? '';

  const hasFilters = !!(searchParams.get('email') || statusValue);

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

      // Sempre volta para a primeira página quando um filtro muda.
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

  const handleEmailConfirm = useCallback(() => {
    navigate(buildUrl({ email: emailQuery.trim() || undefined }));
  }, [buildUrl, emailQuery, navigate]);

  const handleEmailKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === 'Enter') {
        event.preventDefault();
        handleEmailConfirm();
      }
    },
    [handleEmailConfirm],
  );

  const handleEmailClear = useCallback(() => {
    setEmailQuery('');
    navigate(buildUrl({ email: undefined }));
  }, [buildUrl, navigate]);

  const handleStatusChange = useCallback(
    (value: string | null) => {
      navigate(buildUrl({ status: value || undefined }));
    },
    [buildUrl, navigate],
  );

  const handleClearAll = useCallback(() => {
    setEmailQuery('');
    navigate(pathname);
  }, [navigate, pathname]);

  const statusOptions = useMemo(() => STATUS_OPTIONS, []);

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="min-w-0 flex-1 sm:max-w-xs">
        <label htmlFor="search-orders-email" className="sr-only">
          Filtrar por e-mail
        </label>
        <div className="relative">
          <div className="absolute top-0.5 left-1.5">
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground hover:text-foreground"
              onClick={handleEmailConfirm}
              aria-label="Filtrar"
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
            id="search-orders-email"
            type="search"
            placeholder="Filtrar por e-mail…"
            value={emailQuery}
            onChange={(event) => setEmailQuery(event.target.value)}
            onKeyDown={handleEmailKeyDown}
            className="px-9"
            autoComplete="off"
            disabled={isPending}
          />

          {emailQuery && (
            <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 items-center gap-1">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="text-muted-foreground hover:text-foreground"
                onClick={handleEmailClear}
                aria-label="Limpar e-mail"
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

export default OrdersFilters;
