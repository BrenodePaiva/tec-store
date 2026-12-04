'use client';

import { useActionState, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';

import type { FactoryOpts } from 'imask';
import { Loader2Icon, PlusIcon, SaveIcon } from 'lucide-react';

import {
  createProduct,
  deleteProductDraftImage,
  updateProduct,
  type ProductFormState,
} from '@/actions/products';
import { Button } from '@/components/ui/button';
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  createComboboxItems,
} from '@/components/ui/combobox';
import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { MaskedInput } from '@/components/ui/masked-input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';
import type { Money } from '@/shared/domain/money';

import ProductImagesField, { type ProductImageDraft } from './product-images-field';

export type CategoryOption = {
  id: string;
  name: string;
  slug: string;
};

export type EditableProduct = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  basePrice: Money;
  discountPercentage: number;
  stock: number;
  isActive: boolean;
  categoryId: string;
  images: {
    id: string;
    imageUrl: string;
    alt: string | null;
    isPrimary: boolean;
  }[];
};

type ProductFormProps = {
  categories: CategoryOption[];
  /** When provided, the form edits this product. Otherwise it creates a new one. */
  product?: EditableProduct;
  onSuccess: () => void;
};

const initialState: ProductFormState = { status: 'idle' };

/** Formats integer cents to the masked price input (`19990` -> `199,90`). */
const toPriceInput = (value: EditableProduct['basePrice']) =>
  (value.amount / 100).toFixed(2).replace('.', ',');

const PRICE_MASK: FactoryOpts = {
  mask: Number,
  scale: 2,
  radix: ',',
  thousandsSeparator: '.',
  padFractionalZeros: true,
  mapToRadix: ['.'],
  min: 0,
};

const DISCOUNT_MASK: FactoryOpts = {
  mask: Number,
  scale: 0,
  min: 0,
  max: 100,
  autofix: true,
};

const STOCK_MASK: FactoryOpts = {
  mask: Number,
  scale: 0,
  min: 0,
};

const ProductForm = ({ categories, product, onSuccess }: ProductFormProps) => {
  const formId = useId();
  const nameId = `${formId}-name`;
  const slugId = `${formId}-slug`;
  const descriptionId = `${formId}-description`;
  const basePriceId = `${formId}-base-price`;
  const discountId = `${formId}-discount`;
  const stockId = `${formId}-stock`;
  const categoryId = `${formId}-category`;
  const activeId = `${formId}-active`;

  const [name, setName] = useState(product?.name ?? '');
  const [slug, setSlug] = useState(product?.slug ?? '');
  const [category, setCategory] = useState(product?.categoryId ?? '');
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [images, setImages] = useState<ProductImageDraft[]>(
    () =>
      product?.images.map((image) => ({
        id: image.id,
        imageUrl: image.imageUrl,
        alt: image.alt ?? '',
        isPrimary: image.isPrimary,
      })) ?? [],
  );
  const [uploading, setUploading] = useState(false);

  const categoryItems = useMemo(
    () =>
      createComboboxItems(categories, {
        getValue: (option) => option.id,
        getLabel: (option) => option.name,
      }),
    [categories],
  );

  const persistedImageUrlsRef = useRef(
    new Set(product?.images.map((image) => image.imageUrl) ?? []),
  );
  const imageUrlsRef = useRef<string[]>(product?.images.map((image) => image.imageUrl) ?? []);
  const savedRef = useRef(false);

  const discardDraftImage = useCallback((url: string) => {
    // Persisted images are only removed by the server after a successful save.
    if (persistedImageUrlsRef.current.has(url)) {
      return;
    }

    void deleteProductDraftImage(url).catch(() => {});
  }, []);

  const handleImagesChange = useCallback(
    (nextImages: ProductImageDraft[]) => {
      const nextUrls = new Set(nextImages.map((image) => image.imageUrl));

      for (const url of imageUrlsRef.current) {
        if (!nextUrls.has(url)) {
          discardDraftImage(url);
        }
      }

      imageUrlsRef.current = [...nextUrls];
      setImages(nextImages);
    },
    [discardDraftImage],
  );

  // Best-effort cleanup of uploads that were never persisted (dialog closed
  // without saving). The server action refuses URLs already in use.
  useEffect(() => {
    return () => {
      if (!savedRef.current) {
        for (const url of imageUrlsRef.current) {
          discardDraftImage(url);
        }
      }
    };
  }, [discardDraftImage]);

  const submitAction = useCallback(
    async (prevState: ProductFormState, formData: FormData) => {
      const nextState = product
        ? await updateProduct(prevState, formData)
        : await createProduct(prevState, formData);

      if (nextState.status === 'success') {
        savedRef.current = true;

        const warning = nextState.warning;

        toast.add({
          title: product ? 'Produto atualizado' : 'Produto criado',
          description:
            warning ??
            (product
              ? 'As alterações já estão visíveis no catálogo da loja.'
              : 'O novo produto já está disponível no catálogo da loja.'),
          type: warning ? 'warning' : 'success',
          timeout: warning ? 6000 : 3000,
        });

        onSuccess();
      }

      return nextState;
    },
    [onSuccess, product],
  );

  const [state, formAction, pending] = useActionState(submitAction, initialState);

  const nameError = state.fieldErrors?.name;
  const slugError = state.fieldErrors?.slug;
  const descriptionError = state.fieldErrors?.description;
  const basePriceError = state.fieldErrors?.basePrice;
  const discountError = state.fieldErrors?.discountPercentage;
  const stockError = state.fieldErrors?.stock;
  const categoryError = state.fieldErrors?.categoryId;
  const imagesError = state.fieldErrors?.images;
  const formError = state.status === 'error' ? state.message : undefined;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {product && <input type="hidden" name="id" value={product.id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label htmlFor={nameId}>Nome</Label>

          <Input
            id={nameId}
            name="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ex.: Teclado mecânico"
            maxLength={100}
            autoComplete="off"
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? `${nameId}-error` : undefined}
          />

          {nameError && (
            <p id={`${nameId}-error`} className="text-destructive text-xs">
              {nameError}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5 sm:col-span-2">
          <Label htmlFor={slugId}>Slug</Label>

          <Input
            id={slugId}
            name="slug"
            value={slug}
            onChange={(event) => setSlug(event.target.value)}
            placeholder="Ex.: teclado-mecanico"
            maxLength={100}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={Boolean(slugError)}
            aria-describedby={slugError ? `${slugId}-error` : `${slugId}-hint`}
          />

          {slugError ? (
            <p id={`${slugId}-error`} className="text-destructive text-xs">
              {slugError}
            </p>
          ) : (
            <p id={`${slugId}-hint`} className="text-muted-foreground text-xs">
              Use apenas letras minúsculas, números e hífens.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={basePriceId}>Preço</Label>

          <MaskedInput
            id={basePriceId}
            name="basePrice"
            mask={PRICE_MASK}
            prefix="R$"
            defaultValue={product ? toPriceInput(product.basePrice) : ''}
            placeholder="0,00"
            inputMode="decimal"
            autoComplete="off"
            aria-invalid={Boolean(basePriceError)}
            aria-describedby={basePriceError ? `${basePriceId}-error` : undefined}
          />

          {basePriceError && (
            <p id={`${basePriceId}-error`} className="text-destructive text-xs">
              {basePriceError}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={discountId}>Desconto (%)</Label>

          <MaskedInput
            id={discountId}
            name="discountPercentage"
            mask={DISCOUNT_MASK}
            defaultValue={product ? String(product.discountPercentage) : '0'}
            placeholder="0"
            inputMode="numeric"
            autoComplete="off"
            aria-invalid={Boolean(discountError)}
            aria-describedby={discountError ? `${discountId}-error` : undefined}
          />

          {discountError && (
            <p id={`${discountId}-error`} className="text-destructive text-xs">
              {discountError}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={stockId}>Estoque</Label>

          <MaskedInput
            id={stockId}
            name="stock"
            mask={STOCK_MASK}
            defaultValue={product ? String(product.stock) : '0'}
            placeholder="0"
            inputMode="numeric"
            autoComplete="off"
            aria-invalid={Boolean(stockError)}
            aria-describedby={stockError ? `${stockId}-error` : undefined}
          />

          {stockError && (
            <p id={`${stockId}-error`} className="text-destructive text-xs">
              {stockError}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor={categoryId}>Categoria</Label>

          <Combobox
            items={categoryItems}
            value={category || null}
            onValueChange={(value) => setCategory(value ?? '')}
          >
            <ComboboxInput
              id={categoryId}
              placeholder="Selecione uma categoria"
              showClear={Boolean(category)}
              className="w-full"
              aria-invalid={Boolean(categoryError)}
            />
            <ComboboxContent>
              <ComboboxList>
                {categories.map((option) => (
                  <ComboboxItem key={option.id} value={option.id}>
                    {option.name}
                  </ComboboxItem>
                ))}
              </ComboboxList>
            </ComboboxContent>
          </Combobox>

          <input type="hidden" name="categoryId" value={category} />

          {categoryError && <p className="text-destructive text-xs">{categoryError}</p>}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={descriptionId}>
          Descrição <span className="text-muted-foreground font-normal">(opcional)</span>
        </Label>

        <Textarea
          id={descriptionId}
          name="description"
          defaultValue={product?.description ?? ''}
          placeholder="Detalhes e especificações do produto."
          maxLength={2000}
          aria-invalid={Boolean(descriptionError)}
          aria-describedby={descriptionError ? `${descriptionId}-error` : undefined}
        />

        {descriptionError && (
          <p id={`${descriptionId}-error`} className="text-destructive text-xs">
            {descriptionError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label>Imagens</Label>

        <ProductImagesField
          value={images}
          onChange={handleImagesChange}
          onUploadingChange={setUploading}
          disabled={pending}
        />

        {imagesError && <p className="text-destructive text-xs">{imagesError}</p>}
      </div>

      <div className="flex items-center justify-between gap-4 rounded-lg border p-3">
        <div className="flex flex-col gap-0.5">
          <Label htmlFor={activeId}>Produto ativo</Label>
          <p className="text-muted-foreground text-xs">Produtos inativos ficam ocultos na loja.</p>
        </div>

        <Switch
          id={activeId}
          checked={isActive}
          onCheckedChange={setIsActive}
          name="isActive"
          value="true"
          uncheckedValue="false"
          disabled={pending}
        />
      </div>

      {formError && !state.fieldErrors && (
        <p role="alert" className="text-destructive text-sm">
          {formError}
        </p>
      )}

      <DialogFooter>
        <DialogClose render={<Button type="button" variant="outline" disabled={pending} />}>
          Cancelar
        </DialogClose>

        <Button type="submit" disabled={pending || uploading}>
          {pending ? (
            <Loader2Icon className="animate-spin" />
          ) : product ? (
            <SaveIcon />
          ) : (
            <PlusIcon />
          )}
          {pending
            ? 'Salvando…'
            : uploading
              ? 'Enviando imagens…'
              : product
                ? 'Salvar alterações'
                : 'Salvar produto'}
        </Button>
      </DialogFooter>
    </form>
  );
};

export default ProductForm;
