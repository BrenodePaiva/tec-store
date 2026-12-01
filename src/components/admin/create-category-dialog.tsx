'use client';

import { useActionState, useCallback, useState } from 'react';

import { useRouter } from 'next/navigation';

import { Loader2Icon, PlusIcon } from 'lucide-react';

import { createCategory, type CreateCategoryState } from '@/actions/categories';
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

const initialState: CreateCategoryState = { status: 'idle' };

type CreateCategoryFormProps = {
  onSuccess: () => void;
};

function CreateCategoryForm({ onSuccess }: CreateCategoryFormProps) {
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const submitAction = useCallback(
    async (prevState: CreateCategoryState, formData: FormData) => {
      const nextState = await createCategory(prevState, formData);

      if (nextState.status === 'success') {
        toast.add({
          title: 'Categoria criada',
          description: 'A nova categoria já está disponível na loja.',
          type: 'success',
          timeout: 3000,
        });

        onSuccess();
      }

      return nextState;
    },
    [onSuccess],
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

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="category-name">Nome</Label>

        <Input
          id="category-name"
          name="name"
          value={name}
          onChange={handleNameChange}
          placeholder="Ex.: Cadeiras"
          maxLength={60}
          autoComplete="off"
          aria-invalid={Boolean(nameError)}
          aria-describedby={nameError ? 'category-name-error' : undefined}
        />

        {nameError && (
          <p id="category-name-error" className="text-destructive text-xs">
            {nameError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="category-slug">Slug</Label>

        <Input
          id="category-slug"
          name="slug"
          value={slug}
          onChange={handleSlugChange}
          placeholder="Ex.: chairs"
          maxLength={60}
          autoComplete="off"
          spellCheck={false}
          aria-invalid={Boolean(slugError)}
          aria-describedby={slugError ? 'category-slug-error' : 'category-slug-hint'}
        />

        {slugError ? (
          <p id="category-slug-error" className="text-destructive text-xs">
            {slugError}
          </p>
        ) : (
          <p id="category-slug-hint" className="text-muted-foreground text-xs">
            Use apenas letras minúsculas, números e hífens, por exemplo{' '}
            <code className="text-foreground">chairs</code>.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="category-description">
          Descrição <span className="text-muted-foreground font-normal">(opcional)</span>
        </Label>

        <Textarea
          id="category-description"
          name="description"
          placeholder="Uma breve descrição da categoria."
          maxLength={280}
          aria-invalid={Boolean(descriptionError)}
          aria-describedby={descriptionError ? 'category-description-error' : undefined}
        />

        {descriptionError && (
          <p id="category-description-error" className="text-destructive text-xs">
            {descriptionError}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="category-image">
          Imagem <span className="text-muted-foreground font-normal">(opcional)</span>
        </Label>

        <CategoryImageUpload
          id="category-image"
          value={imageUrl}
          onChange={setImageUrl}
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
          {pending ? <Loader2Icon className="animate-spin" /> : <PlusIcon />}
          {pending ? 'Salvando…' : 'Salvar categoria'}
        </Button>
      </DialogFooter>
    </form>
  );
}

export function CreateCategoryDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  const handleSuccess = useCallback(() => {
    setOpen(false);
    router.refresh();
  }, [router]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button type="button" />}>
        <PlusIcon />
        Adicionar
      </DialogTrigger>

      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nova categoria</DialogTitle>
          <DialogDescription>
            Cadastre uma categoria para organizar os produtos da loja.
          </DialogDescription>
        </DialogHeader>

        <CreateCategoryForm onSuccess={handleSuccess} />
      </DialogContent>
    </Dialog>
  );
}
