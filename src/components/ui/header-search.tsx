'use client';

import { useId, useState } from 'react';

import { useRouter, useSearchParams } from 'next/navigation';

import { SearchIcon, XIcon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

const SEARCH_INPUT_CLASS = 'h-9 pr-9 pl-8 [&::-webkit-search-cancel-button]:appearance-none';

export const HeaderSearchFallback = () => (
  <>
    <div className="hidden max-w-sm flex-1 lg:block">
      <Input
        type="search"
        placeholder="Buscar produtos…"
        className={SEARCH_INPUT_CLASS}
        aria-label="Buscar produtos"
        disabled
      />
    </div>
    <Button
      type="button"
      variant="outline"
      size="icon"
      className="lg:hidden"
      aria-label="Buscar produtos"
      disabled
    >
      <SearchIcon />
    </Button>
  </>
);

const HeaderSearchForm = ({ initialQuery }: { initialQuery: string }) => {
  const router = useRouter();

  const [value, setValue] = useState(initialQuery);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const desktopInputId = useId();
  const mobileInputId = useId();

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const query = value.trim();
    router.push(query ? `/search?q=${encodeURIComponent(query)}` : '/search');
    setIsMobileOpen(false);
  };

  const clear = () => setValue('');

  const renderForm = (inputId: string, autoFocus = false) => (
    <form role="search" action="/search" onSubmit={submit} className="w-full">
      <label htmlFor={inputId} className="sr-only">
        Buscar produtos
      </label>
      <div className="relative">
        <SearchIcon
          className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2"
          aria-hidden="true"
        />
        <Input
          id={inputId}
          name="q"
          type="search"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          placeholder="Buscar produtos…"
          autoComplete="off"
          enterKeyHint="search"
          autoFocus={autoFocus}
          className={SEARCH_INPUT_CLASS}
        />
        {value && (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            className="text-muted-foreground hover:text-foreground absolute top-1/2 right-1 -translate-y-1/2"
            onClick={clear}
            aria-label="Limpar busca"
          >
            <XIcon />
          </Button>
        )}
      </div>
    </form>
  );

  return (
    <>
      <div className="hidden max-w-sm flex-1 xl:block">{renderForm(desktopInputId)}</div>

      <Dialog open={isMobileOpen} onOpenChange={setIsMobileOpen}>
        <DialogTrigger
          render={
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="xl:hidden"
              aria-label="Buscar produtos"
            />
          }
        >
          <SearchIcon />
        </DialogTrigger>
        <DialogContent className="top-20 translate-y-0">
          <DialogHeader>
            <DialogTitle>Buscar produtos</DialogTitle>
          </DialogHeader>
          {renderForm(mobileInputId, true)}
        </DialogContent>
      </Dialog>
    </>
  );
};

const HeaderSearch = () => {
  const searchParams = useSearchParams();
  const urlQuery = searchParams.get('q') ?? '';

  return <HeaderSearchForm key={urlQuery} initialQuery={urlQuery} />;
};

export default HeaderSearch;
