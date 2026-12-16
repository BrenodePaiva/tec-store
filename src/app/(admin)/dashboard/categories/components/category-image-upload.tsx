'use client';

import { useEffect, useRef, useState } from 'react';

import { ImagePlusIcon, Loader2Icon, RefreshCwIcon, TriangleAlertIcon, XIcon } from 'lucide-react';

import { createCategoryUploadUrl } from '@/actions/categories';
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from '@/components/ui/attachment';
import { cn } from '@/lib/utils';

const ACCEPTED_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const MAX_FILE_SIZE_LABEL = '5 MB';

type CategoryImageUploadProps = {
  id?: string;
  name?: string;
  value: string | null;
  onChange: (url: string | null) => void;
  onUploadingChange?: (uploading: boolean) => void;
  disabled?: boolean;
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const CategoryImageUpload = ({
  id,
  name = 'imageUrl',
  value,
  onChange,
  onUploadingChange,
  disabled = false,
}: CategoryImageUploadProps) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [fileSize, setFileSize] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  const updateUploading = (nextUploading: boolean) => {
    setUploading(nextUploading);
    onUploadingChange?.(nextUploading);
  };

  const clearObjectUrl = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
  };

  const openPicker = () => {
    if (!disabled && !uploading) {
      inputRef.current?.click();
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) {
      return;
    }

    if (!ACCEPTED_CONTENT_TYPES.includes(file.type as (typeof ACCEPTED_CONTENT_TYPES)[number])) {
      setError('Formato inválido. Envie uma imagem JPG, PNG ou WebP.');
      return;
    }

    if (file.size > MAX_FILE_SIZE) {
      setError(`A imagem deve ter no máximo ${MAX_FILE_SIZE_LABEL}.`);
      return;
    }

    setError(null);
    setFileName(file.name);
    setFileSize(file.size);

    clearObjectUrl();
    objectUrlRef.current = URL.createObjectURL(file);
    setPreviewUrl(objectUrlRef.current);
    updateUploading(true);

    try {
      const result = await createCategoryUploadUrl({
        fileName: file.name,
        contentType: file.type,
        size: file.size,
      });

      if (!result.success) {
        throw new Error(result.error);
      }

      const formData = new FormData();
      for (const [fieldName, fieldValue] of Object.entries(result.fields)) {
        formData.append(fieldName, fieldValue);
      }
      formData.append('file', file);

      const response = await fetch(result.uploadUrl, {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('Não foi possível enviar a imagem para o storage.');
      }

      clearObjectUrl();
      setPreviewUrl(result.publicUrl);
      onChange(result.publicUrl);
    } catch (uploadError) {
      clearObjectUrl();
      setPreviewUrl(null);
      setFileName(null);
      setFileSize(null);
      setError(
        uploadError instanceof Error ? uploadError.message : 'Não foi possível enviar a imagem.',
      );
    } finally {
      updateUploading(false);
    }
  };

  const handleRemove = () => {
    clearObjectUrl();
    setPreviewUrl(null);
    setFileName(null);
    setFileSize(null);
    setError(null);
    onChange(null);
  };

  const displayUrl = previewUrl ?? value;
  const hasImage = Boolean(displayUrl);
  const state = uploading ? 'uploading' : hasImage ? 'done' : error ? 'error' : 'idle';

  return (
    <Attachment
      state={state}
      className={cn('w-full', disabled && 'pointer-events-none opacity-60')}
    >
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={ACCEPTED_CONTENT_TYPES.join(',')}
        className="sr-only"
        onChange={handleFileChange}
        disabled={disabled || uploading}
      />
      <input type="hidden" name={name} value={value ?? ''} />

      <AttachmentMedia variant={hasImage ? 'image' : 'icon'}>
        {hasImage ? (
          // eslint-disable-next-line @next/next/no-img-element -- blob/remote preview, not a static asset
          <img src={displayUrl!} alt="" className="size-full object-cover" />
        ) : uploading ? (
          <Loader2Icon className="animate-spin" />
        ) : error ? (
          <TriangleAlertIcon />
        ) : (
          <ImagePlusIcon />
        )}
      </AttachmentMedia>

      <AttachmentContent className="pointer-events-none">
        {uploading ? (
          <>
            <AttachmentTitle>{fileName ?? 'Enviando imagem…'}</AttachmentTitle>
            <AttachmentDescription>Enviando imagem…</AttachmentDescription>
          </>
        ) : hasImage ? (
          <>
            <AttachmentTitle>{fileName ?? 'Imagem da categoria'}</AttachmentTitle>
            <AttachmentDescription className={cn(error && 'text-destructive')}>
              {error ?? (fileSize ? formatFileSize(fileSize) : 'Pronta para salvar')}
            </AttachmentDescription>
          </>
        ) : error ? (
          <>
            <AttachmentTitle>Não foi possível enviar</AttachmentTitle>
            <AttachmentDescription>{error}</AttachmentDescription>
          </>
        ) : (
          <>
            <AttachmentTitle>Adicionar imagem</AttachmentTitle>
            <AttachmentDescription>
              JPG, PNG ou WebP · até {MAX_FILE_SIZE_LABEL}
            </AttachmentDescription>
          </>
        )}
      </AttachmentContent>

      {hasImage && !uploading ? (
        <AttachmentActions>
          <AttachmentAction
            type="button"
            aria-label="Substituir imagem"
            title="Substituir imagem"
            onClick={openPicker}
            disabled={disabled}
          >
            <RefreshCwIcon />
          </AttachmentAction>

          <AttachmentAction
            type="button"
            aria-label="Remover imagem"
            title="Remover imagem"
            className="text-muted-foreground hover:text-destructive"
            onClick={handleRemove}
            disabled={disabled}
          >
            <XIcon />
          </AttachmentAction>
        </AttachmentActions>
      ) : null}

      {!uploading && !hasImage ? (
        <AttachmentTrigger
          aria-label="Selecionar imagem"
          onClick={openPicker}
          disabled={disabled}
        />
      ) : null}
    </Attachment>
  );
};

export default CategoryImageUpload;
