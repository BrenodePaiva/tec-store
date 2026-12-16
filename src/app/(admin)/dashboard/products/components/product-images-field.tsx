'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { ImagePlusIcon, Loader2Icon, StarIcon, Trash2Icon } from 'lucide-react';

import { createProductUploadUrl } from '@/actions/products';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { PRODUCT_MAX_IMAGES } from '@/modules/catalog/domain';

const ACCEPTED_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_FILE_SIZE_LABEL = '5 MB';
const MAX_IMAGES = PRODUCT_MAX_IMAGES;

export type ProductImageDraft = {
  id: string;
  imageUrl: string;
  alt: string;
  isPrimary: boolean;
};

type PendingUpload = {
  id: string;
  fileName: string;
  previewUrl: string;
  file: File;
};

type ProductImagesFieldProps = {
  value: ProductImageDraft[];
  onChange: (images: ProductImageDraft[]) => void;
  onUploadingChange?: (uploading: boolean) => void;
  disabled?: boolean;
};

const isAcceptedType = (type: string) =>
  ACCEPTED_CONTENT_TYPES.includes(type as (typeof ACCEPTED_CONTENT_TYPES)[number]);

function makeId(): string {
  return globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
}

const ProductImagesField = ({
  value,
  onChange,
  onUploadingChange,
  disabled = false,
}: ProductImagesFieldProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingRef = useRef<PendingUpload[]>([]);

  const [pending, setPending] = useState<PendingUpload[]>([]);
  const [error, setError] = useState<string | null>(null);

  const uploading = pending.length > 0;

  useEffect(() => {
    pendingRef.current = pending;
  }, [pending]);

  useEffect(() => {
    onUploadingChange?.(uploading);
  }, [onUploadingChange, uploading]);

  useEffect(() => {
    return () => {
      for (const item of pendingRef.current) {
        URL.revokeObjectURL(item.previewUrl);
      }
    };
  }, []);

  const openPicker = useCallback(() => {
    if (!disabled && !uploading && value.length < MAX_IMAGES) {
      inputRef.current?.click();
    }
  }, [disabled, uploading, value.length]);

  const handleFiles = useCallback(
    async (files: File[]) => {
      setError(null);

      const slots = MAX_IMAGES - value.length;

      if (slots <= 0) {
        setError(`Você pode adicionar até ${MAX_IMAGES} imagens.`);
        return;
      }

      if (files.length > slots) {
        setError(`Você pode adicionar até ${MAX_IMAGES} imagens.`);
      }

      const validFiles: File[] = [];

      for (const file of files.slice(0, slots)) {
        if (!isAcceptedType(file.type)) {
          setError('Formato inválido. Envie imagens JPG, PNG ou WebP.');
          continue;
        }

        if (file.size > MAX_FILE_SIZE) {
          setError(`Cada imagem deve ter no máximo ${MAX_FILE_SIZE_LABEL}.`);
          continue;
        }

        validFiles.push(file);
      }

      if (validFiles.length === 0) {
        return;
      }

      const newPending: PendingUpload[] = validFiles.map((file) => ({
        id: makeId(),
        fileName: file.name,
        previewUrl: URL.createObjectURL(file),
        file,
      }));

      setPending((current) => [...current, ...newPending]);

      const uploaded: ProductImageDraft[] = [];

      for (const item of newPending) {
        try {
          const result = await createProductUploadUrl({
            fileName: item.file.name,
            contentType: item.file.type,
            size: item.file.size,
          });

          if (!result.success) {
            throw new Error(result.error);
          }

          const formData = new FormData();
          for (const [fieldName, fieldValue] of Object.entries(result.fields)) {
            formData.append(fieldName, fieldValue);
          }
          formData.append('file', item.file);

          const response = await fetch(result.uploadUrl, {
            method: 'POST',
            body: formData,
          });

          if (!response.ok) {
            throw new Error('Não foi possível enviar a imagem para o storage.');
          }

          uploaded.push({
            id: item.id,
            imageUrl: result.publicUrl,
            alt: '',
            isPrimary: false,
          });
        } catch (uploadError) {
          setError(
            uploadError instanceof Error
              ? uploadError.message
              : 'Não foi possível enviar a imagem.',
          );
        } finally {
          URL.revokeObjectURL(item.previewUrl);
          setPending((current) => current.filter((pendingItem) => pendingItem.id !== item.id));
        }
      }

      if (uploaded.length > 0) {
        const nextImages = [...value, ...uploaded];
        const hasPrimary = nextImages.some((image) => image.isPrimary);

        onChange(
          nextImages.map((image, index) => ({
            ...image,
            isPrimary: image.isPrimary || (!hasPrimary && index === 0),
          })),
        );
      }
    },
    [onChange, value],
  );

  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';

    if (files.length > 0) {
      void handleFiles(files);
    }
  };

  const handleSetPrimary = (id: string) => {
    onChange(value.map((image) => ({ ...image, isPrimary: image.id === id })));
  };

  const handleRemove = (id: string) => {
    const nextImages = value.filter((image) => image.id !== id);

    if (nextImages.length > 0 && !nextImages.some((image) => image.isPrimary)) {
      nextImages[0] = { ...nextImages[0], isPrimary: true };
    }

    onChange(nextImages);
  };

  const handleAltChange = (id: string, alt: string) => {
    onChange(value.map((image) => (image.id === id ? { ...image, alt } : image)));
  };

  const serializedImages = JSON.stringify(
    value.map(({ imageUrl, alt, isPrimary }) => ({ imageUrl, alt, isPrimary })),
  );

  return (
    <div className="flex flex-col gap-2">
      <input type="hidden" name="images" value={serializedImages} />

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_CONTENT_TYPES.join(',')}
        multiple
        className="sr-only"
        onChange={handleInputChange}
        disabled={disabled || uploading}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {value.map((image) => (
          <div key={image.id} className="bg-card overflow-hidden rounded-xl border shadow-xs">
            <div className="bg-muted relative aspect-square">
              {/* eslint-disable-next-line @next/next/no-img-element -- remote upload preview */}
              <img src={image.imageUrl} alt="" className="size-full object-contain" />

              <div className="absolute inset-x-0 top-0 flex items-start justify-between p-1.5">
                <Button
                  type="button"
                  size="icon-xs"
                  variant={image.isPrimary ? 'default' : 'secondary'}
                  className="shadow-sm"
                  onClick={() => handleSetPrimary(image.id)}
                  disabled={disabled}
                  aria-pressed={image.isPrimary}
                  aria-label={
                    image.isPrimary ? 'Imagem principal' : 'Definir como imagem principal'
                  }
                  title={image.isPrimary ? 'Imagem principal' : 'Definir como imagem principal'}
                >
                  <StarIcon className={cn(image.isPrimary && 'fill-current')} />
                </Button>

                <Button
                  type="button"
                  size="icon-xs"
                  variant="secondary"
                  className="text-muted-foreground hover:text-destructive shadow-sm"
                  onClick={() => handleRemove(image.id)}
                  disabled={disabled}
                  aria-label="Remover imagem"
                  title="Remover imagem"
                >
                  <Trash2Icon />
                </Button>
              </div>

              {image.isPrimary && (
                <span className="bg-background/90 text-foreground absolute bottom-1.5 left-1.5 rounded-full px-2 py-0.5 text-[0.7rem] font-medium shadow-sm">
                  Principal
                </span>
              )}
            </div>

            <div className="p-2">
              <Input
                value={image.alt}
                onChange={(event) => handleAltChange(image.id, event.target.value)}
                placeholder="Texto alternativo"
                maxLength={140}
                className="h-7 text-xs"
                disabled={disabled}
                aria-label="Texto alternativo da imagem"
              />
            </div>
          </div>
        ))}

        {pending.map((item) => (
          <div
            key={item.id}
            className="bg-card overflow-hidden rounded-xl border shadow-xs"
            title={item.fileName}
          >
            <div className="bg-muted relative aspect-square">
              {/* eslint-disable-next-line @next/next/no-img-element -- blob preview */}
              <img src={item.previewUrl} alt="" className="size-full object-contain" />
              <div className="bg-background/60 absolute inset-0 flex items-center justify-center">
                <Loader2Icon className="text-foreground size-5 animate-spin" />
              </div>
            </div>
            <div className="p-2">
              <p className="text-muted-foreground truncate text-xs">{item.fileName}</p>
            </div>
          </div>
        ))}

        {value.length + pending.length < MAX_IMAGES && (
          <button
            type="button"
            onClick={openPicker}
            disabled={disabled || uploading}
            className={cn(
              'text-muted-foreground hover:bg-muted/50 flex aspect-square w-full flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed transition-colors',
              'focus-visible:ring-ring/50 outline-none focus-visible:ring-3 disabled:pointer-events-none disabled:opacity-50',
            )}
          >
            <ImagePlusIcon className="size-5" />
            <span className="text-xs font-medium">Adicionar</span>
          </button>
        )}
      </div>

      <p className="text-muted-foreground text-xs">
        JPG, PNG ou WebP · até {MAX_FILE_SIZE_LABEL} por imagem · máximo de {MAX_IMAGES} imagens
      </p>

      {error && (
        <p role="alert" className="text-destructive text-xs">
          {error}
        </p>
      )}
    </div>
  );
};

export default ProductImagesField;
