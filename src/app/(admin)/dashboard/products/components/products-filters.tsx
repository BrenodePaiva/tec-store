'use client';

import { useState, useCallback, useMemo, useTransition } from 'react';

import { useRouter, useSearchParams, usePathname } from 'next/navigation';

import { SearchIcon, XIcon, Loader2Icon, FilterXIcon } from 'lucide-react';

import UpsertProductDialog from '@/app/(admin)/dashboard/products/components/upsert-product-dialog';
import { Button } from '@/components/ui/button';
import {
  Combobox,
  ComboboxInput,
  ComboboxContent,
  ComboboxList,
  ComboboxItem,
  createComboboxItems,
} from '@/components/ui/combobox';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';

type AdminCategoryOption = {
  id: string;
  name: string;
  slug: string;
};

type ProductsFiltersProps = {
  categories: AdminCategoryOption[];
};

const STATUS_OPTIONS = [
  { value: '', label: 'Todos os status' },
  { value: 'active', label: 'Ativo' },
  { value: 'inactive', label: 'Inativo' },
];

const STOCK_OPTIONS = [
  { value: '', label: 'Todo estoque' },
  { value: 'in', label: 'Disponível' },
  { value: 'out', label: 'Esgotado' },
];

const statusItems = createComboboxItems(STATUS_OPTIONS, {
  getValue: (option) => option.value,
  getLabel: (option) => option.label,
});

const stockItems = createComboboxItems(STOCK_OPTIONS, {
  getValue: (option) => option.value,
  getLabel: (option) => option.label,
});

const ProductsFilters = ({ categories }: ProductsFiltersProps) => {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [isPending, startTransition] = useTransition();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') ?? '');

  const categoryValue = searchParams.get('category') ?? '';
  const statusValue = searchParams.get('status') ?? '';
  const stockValue = searchParams.get('stock') ?? '';

  const hasFilters = !!(
    searchParams.get('q') ||
    searchParams.get('category') ||
    searchParams.get('status') ||
    searchParams.get('stock')
  );

  const buildUrl = useCallback(
    (params: Record<string, string | undefined>) => {
      const urlParams = new URLSearchParams(searchParams.toString());

      for (const [key, value] of Object.entries(params)) {
        if (value === undefined) {
          urlParams.delete(key);
        } else if (value === '') {
          urlParams.delete(key);
        } else {
          urlParams.set(key, value);
        }
      }

      // Always reset page when filters change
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

  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value);
  }, []);

  const handleSearchKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        navigate(buildUrl({ q: searchQuery || undefined }));
      }
    },
    [buildUrl, navigate, searchQuery],
  );

  const handleSearchConfirm = useCallback(() => {
    navigate(buildUrl({ q: searchQuery || undefined }));
  }, [buildUrl, navigate, searchQuery]);

  const handleSearchClear = useCallback(() => {
    setSearchQuery('');
    navigate(buildUrl({ q: undefined }));
  }, [buildUrl, navigate]);

  const handleCategoryChange = useCallback(
    (value: string | null) => {
      navigate(buildUrl({ category: value || undefined }));
    },
    [buildUrl, navigate],
  );

  const handleStatusChange = useCallback(
    (value: string | null) => {
      navigate(buildUrl({ status: value || undefined }));
    },
    [buildUrl, navigate],
  );

  const handleStockChange = useCallback(
    (value: string | null) => {
      navigate(buildUrl({ stock: value || undefined }));
    },
    [buildUrl, navigate],
  );

  const handleClearAll = useCallback(() => {
    setSearchQuery('');
    navigate(pathname);
  }, [navigate, pathname]);

  const categoryOptions = useMemo(
    () => [
      { value: '', label: 'Todas as categorias' },
      ...categories.map((category) => ({ value: category.slug, label: category.name })),
    ],
    [categories],
  );

  const categoryItems = useMemo(
    () =>
      createComboboxItems(categoryOptions, {
        getValue: (option) => option.value,
        getLabel: (option) => option.label,
      }),
    [categoryOptions],
  );

  return (
    <div className="flex flex-col gap-3 sm:gap-4">
      {/* Search */}
      <div className="flex min-w-0 flex-1 flex-col-reverse justify-between gap-2.5 sm:flex-row">
        <div className="sm:max-w-2xs">
          <label htmlFor="search-products" className="sr-only">
            Buscar produtos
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
              id="search-products"
              type="search"
              placeholder="Buscar por nome ou slug…"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              onKeyDown={handleSearchKeyDown}
              className="px-9"
              autoComplete="off"
              disabled={isPending}
            />
            <div className="absolute top-1/2 right-1.5 flex -translate-y-1/2 items-center gap-1">
              {searchQuery && (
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
              )}
            </div>
          </div>
        </div>

        <UpsertProductDialog categories={categories} />
      </div>

      {/* Category / Status / Stock comboboxes */}
      <div className="flex w-full flex-col items-end justify-center gap-2 sm:w-auto sm:flex-row sm:gap-3">
        {/* Category Combobox */}
        <div className="w-full sm:w-56">
          <Combobox
            items={categoryItems}
            value={categoryValue}
            onValueChange={handleCategoryChange}
          >
            <ComboboxInput
              placeholder="Todas as categorias"
              showClear={!!categoryValue}
              disabled={isPending}
              className="w-full"
            />
            <ComboboxContent>
              <ComboboxList>
                {categoryOptions.map((opt) => (
                  <ComboboxItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </ComboboxItem>
                ))}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>

        {/* Status Combobox */}
        <div className="w-full sm:w-40">
          <Combobox items={statusItems} value={statusValue} onValueChange={handleStatusChange}>
            <ComboboxInput
              placeholder="Todos os status"
              showClear={!!statusValue}
              disabled={isPending}
              className="w-full"
            />
            <ComboboxContent>
              <ComboboxList>
                {STATUS_OPTIONS.map((opt) => (
                  <ComboboxItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </ComboboxItem>
                ))}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>

        {/* Stock Combobox */}
        <div className="w-full sm:w-40">
          <Combobox items={stockItems} value={stockValue} onValueChange={handleStockChange}>
            <ComboboxInput
              placeholder="Todo estoque"
              showClear={!!stockValue}
              disabled={isPending}
              className="w-full"
            />
            <ComboboxContent>
              <ComboboxList>
                {STOCK_OPTIONS.map((opt) => (
                  <ComboboxItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </ComboboxItem>
                ))}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>
        </div>
      </div>

      {/* Clear all filters */}
      {hasFilters && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="gap-1.5 self-auto sm:self-center"
          onClick={handleClearAll}
          disabled={isPending}
        >
          <FilterXIcon className="size-3.5" />
          <span>Limpar filtros</span>
        </Button>
      )}
    </div>
  );
};

export default ProductsFilters;
