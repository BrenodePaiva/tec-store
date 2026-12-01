'use client';

import { useActionState, useCallback, useEffect, useId, useRef, useState } from 'react';

import { useRouter } from 'next/navigation';

import { Loader2Icon, PlusIcon, SaveIcon } from 'lucide-react';

import {
  createCategory,
  deleteCategoryDraftImage,
  updateCategory,
  type CategoryFormState,
} from '@/actions/categories';
import { CategoryImageUpload } from '@/components/admin/category-image-upload';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { toast } from '@/components/ui/toast';

export type EditableCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
};

const initialState: CategoryFormState = { status: 'idle' };

type CategoryFormProps = {
  category?: EditableCategory;
  onSuccess: () => void;
};

function CategoryForm({ category, onSuccess }: CategoryFormProps) {
  const formId = useId();
  const nameId = `${formId}-name`;
  const slugId = `${formId}-slug`;
  const descriptionId = `${formId}-description`;
  const imageId = `${formId}-image`;

  const [name, setName] = useState(category?.name ?? '');
  const [slug, setSlug] = useState(category?.slug ?? '');
  const [imageUrl, setImageUrl] = useState<string | null>(category?.imageUrl ?? null);
  const [uploading, setUploading] = useState(false);

  const initialImageUrlRef = useRef<string | null>(category?.imageUrl ?? null);
  const imageUrlRef = useRef<string | null>(category?.imageUrl ?? null);
  const savedRef = useRef(false);

  const discardDraftImage = useCallback((url: string | null) => {
    if (!url || url === initialImageUrlRef.current) {
      return;
    }

    void deleteCategoryDraftImage(url).catch(() => {});
  }, []);

  const handleImageChange = useCallback(
    (nextUrl: string | null) => {
      const previousUrl = imageUrlRef.current;

      // A previously uploaded draft is being replaced/removed before saving.
      if (previousUrl && previousUrl !== nextUrl) {
        discardDraftImage(previousUrl);
      }

      imageUrlRef.current = nextUrl;
      setImageUrl(nextUrl);
    },
    [discardDraftImage],
  );

  // Best-effort cleanup of uploads that were never persisted (dialog closed
  // without saving or the page was left). The server action refuses URLs that
  // are already referenced by a category.
  useEffect(() => {
    return () => {
      if (!savedRef.current) {
        discardDraftImage(imageUrlRef.current);
      }
    };
  }, [discardDraftImage]);

  const submitAction = useCallback(
    async (prevState: CategoryFormState, formData: FormData) => {
      const nextState = category
        ? await updateCategory(prevState, formData)
        : await createCategory(prevState, formData);

      if (nextState.status === 'success') {
        savedRef.current = true;

        const warning = nextState.warning;

        toast.add({
          title: category ? 'Categoria atualizada' : 'Categoria criada',
          description:
            warning ??
            (category
              ? 'As alterações já estão visíveis na loja.'
              : 'A nova categoria já está disponível na loja.'),
          type: warning ? 'warning' : 'success',
          timeout: warning ? 6000 : 3000,
        });

        onSuccess();
      }

      return nextState;
    },
    [category, onSuccess],
  );

  const [state, formAction, pending] = useActionState(submitAction, initialState);

  const handleNameChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setName(event.target.value);
  };

  const handleSlugChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setSlug(event.target.value);
  };

  const nameError = state.fieldErrors?.name;
  const slugError = state.fieldErrors?.slug;
  const descriptionError = state.fieldErrors?.description;
  const imageError = state.fieldErrors?.imageUrl;
  const formError = state.status === 'error' ? state.message : undefined;

  const submitLabel = category ? 'Salvar alterações' : 'Salvar categoria';
  const SubmitIcon = category ? SaveIcon : PlusIcon;

  return (
    <form action={formAction} className="flex flex-col gap-4">
      {category && <input type="hidden" name="id" value={category.id} />}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={nameId}>Nome</Label>

        <Input
          id={nameId}
          name="name"
          value={name}
          onChange={handleNameChange}
          placeholder="Ex.: Cadeiras"
          maxLength={60}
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

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={slugId}>Slug</Label>

        <Input
          id={slugId}
          name="slug"
          value={slug}
          onChange={handleSlugChange}
          placeholder="Ex.: chairs"
          maxLength={60}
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
            Use apenas letras minúsculas, números e hífens, por exemplo{' '}
            <code className="text-foreground">chairs</code>.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor={descriptionId}>
          Descrição <span className="text-muted-foreground font-normal">(opcional)</span>
        </Label>

        <Textarea
          id={descriptionId}
          name="description"
          defaultValue={category?.description ?? ''}
          placeholder="Uma breve descrição da categoria."
          maxLength={280}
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
        <Label htmlFor={imageId}>
          Imagem <span className="text-muted-foreground font-normal">(opcional)</span>
        </Label>

        <CategoryImageUpload
          id={imageId}
          value={imageUrl}
          onChange={handleImageChange}
          onUploadingChange={setUploading}
          disabled={pending}
        />

        {imageError && <p className="text-destructive text-xs">{imageError}</p>}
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
          {pending ? <Loader2Icon className="animate-spin" /> : <SubmitIcon />}
          {pending ? 'Salvando…' : submitLabel}
        </Button>
      </DialogFooter>
    </form>
  );
}

type UpsertCategoryDialogProps = {
  /** When provided, the dialog edits this category. Otherwise it creates a new one. */
  category?: EditableCategory;
  /** Controlled open state. Omit to let the dialog manage it (create mode). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Custom trigger. Defaults to the "Adicionar" button in create mode. */
  trigger?: React.ReactElement;
};

export function UpsertCategoryDialog({
  category,
  open: controlledOpen,
  onOpenChange,
  trigger,
}: UpsertCategoryDialogProps) {
  const router = useRouter();
  const [uncontrolledOpen, setUncontrolledOpen] = useState(false);

  const open = controlledOpen ?? uncontrolledOpen;

  const setOpen = useCallback(
    (nextOpen: boolean) => {
      if (onOpenChange) {
        onOpenChange(nextOpen);
      } else {
        setUncontrolledOpen(nextOpen);
      }
    },
    [onOpenChange],
  );

  const handleSuccess = useCallback(() => {
    setOpen(false);
    router.refresh();
  }, [router, setOpen]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      setOpen(nextOpen);
    },
    [setOpen],
  );

  const createTrigger = trigger ?? (
    <Button type="button">
      <PlusIcon />
      Adicionar
    </Button>
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      {!category && <DialogTrigger render={createTrigger} />}

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{category ? 'Editar categoria' : 'Nova categoria'}</DialogTitle>
          <DialogDescription>
            {category
              ? 'Atualize os dados da categoria selecionada.'
              : 'Cadastre uma categoria para organizar os produtos da loja.'}
          </DialogDescription>
        </DialogHeader>

        <CategoryForm category={category} onSuccess={handleSuccess} />
      </DialogContent>
    </Dialog>
  );
}
