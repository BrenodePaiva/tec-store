'use server';

import { revalidatePath, updateTag } from 'next/cache';

import { z } from 'zod';

import { requireAdmin } from '@/lib/auth-guard';
import {
  CATEGORY_IMAGE_CONTENT_TYPES,
  CATEGORY_IMAGE_MAX_SIZE,
  createCategory as createCategoryUseCase,
  createCategoryUploadUrl as createCategoryUploadUrlUseCase,
  deleteCategory as deleteCategoryUseCase,
  deleteCategoryDraftImage as deleteCategoryDraftImageUseCase,
  updateCategory as updateCategoryUseCase,
  type ImageCleanup,
} from '@/modules/catalog';
import { isDomainError } from '@/shared/domain/errors';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type CategoryFormField = 'name' | 'slug' | 'description' | 'imageUrl';

export type CategoryFormState = {
  status: 'idle' | 'success' | 'error';
  message?: string;
  fieldErrors?: Partial<Record<CategoryFormField, string>>;
  /** Non-blocking issue after a successful save (e.g. failed S3 cleanup). */
  warning?: string;
};

const categoryFieldsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Informe ao menos 2 caracteres.')
    .max(60, 'Use no máximo 60 caracteres.'),
  slug: z
    .string()
    .trim()
    .min(2, 'Informe ao menos 2 caracteres.')
    .max(60, 'Use no máximo 60 caracteres.')
    .regex(SLUG_PATTERN, 'Use apenas letras minúsculas, números e hífens.'),
  description: z.string().trim().max(280, 'Use no máximo 280 caracteres.').optional(),
});

const createCategorySchema = categoryFieldsSchema.extend({
  imageUrl: z.url('Informe uma URL válida.').optional(),
});

const updateCategorySchema = categoryFieldsSchema.extend({
  imageUrl: z.url('Informe uma URL válida.').optional(),
});

const uploadUrlSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  contentType: z.enum(CATEGORY_IMAGE_CONTENT_TYPES),
  size: z.number().int().positive().max(CATEGORY_IMAGE_MAX_SIZE),
});

function readOptionalString(value: FormDataEntryValue | null): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : undefined;
}

function getFieldErrors(error: z.ZodError): Partial<Record<CategoryFormField, string>> {
  const fieldErrors: Partial<Record<CategoryFormField, string>> = {};

  for (const issue of error.issues) {
    const field = issue.path[0];

    if (typeof field === 'string' && !(field in fieldErrors)) {
      fieldErrors[field as CategoryFormField] = issue.message;
    }
  }

  return fieldErrors;
}

function toCategoryFormError(error: unknown): CategoryFormState {
  if (isDomainError(error)) {
    if (error.code === 'SLUG_TAKEN') {
      return {
        status: 'error',
        message: error.message,
        fieldErrors: { slug: error.message },
      };
    }

    if (error.code === 'IMAGE_NOT_MANAGED') {
      return {
        status: 'error',
        message: 'Revise os campos destacados.',
        fieldErrors: { imageUrl: error.message },
      };
    }

    if (error.code === 'CATEGORY_NOT_FOUND' || error.code === 'CATEGORY_HAS_PRODUCTS') {
      return { status: 'error', message: error.message };
    }
  }

  return {
    status: 'error',
    message: 'Não foi possível salvar a categoria. Tente novamente.',
  };
}

export async function createCategory(
  _prevState: CategoryFormState,
  formData: FormData,
): Promise<CategoryFormState> {
  await requireAdmin();

  const parsed = createCategorySchema.safeParse({
    name: formData.get('name') ?? '',
    slug: formData.get('slug') ?? '',
    description: readOptionalString(formData.get('description')),
    imageUrl: readOptionalString(formData.get('imageUrl')),
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Revise os campos destacados.',
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    await createCategoryUseCase(parsed.data);
  } catch (error) {
    console.error('[categories] failed to create category', error);

    return toCategoryFormError(error);
  }

  updateTag('categories');
  revalidatePath('/dashboard/categories');

  return { status: 'success', message: 'Categoria criada com sucesso.' };
}

export async function updateCategory(
  _prevState: CategoryFormState,
  formData: FormData,
): Promise<CategoryFormState> {
  await requireAdmin();

  const parsedId = z.uuid().safeParse(formData.get('id'));

  if (!parsedId.success) {
    return {
      status: 'error',
      message: 'Categoria inválida. Feche o formulário e tente novamente.',
    };
  }

  const parsed = updateCategorySchema.safeParse({
    name: formData.get('name') ?? '',
    slug: formData.get('slug') ?? '',
    description: readOptionalString(formData.get('description')),
    imageUrl: readOptionalString(formData.get('imageUrl')),
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Revise os campos destacados.',
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  let result: Awaited<ReturnType<typeof updateCategoryUseCase>>;

  try {
    result = await updateCategoryUseCase({ id: parsedId.data, ...parsed.data });
  } catch (error) {
    console.error('[categories] failed to update category', error);

    return toCategoryFormError(error);
  }

  updateTag('categories');
  revalidatePath('/dashboard/categories');

  if (result.slugChanged) {
    revalidatePath('/category/[slug]', 'page');
  }

  if (result.imageCleanup === 'failed') {
    return {
      status: 'success',
      message: 'Categoria atualizada com sucesso.',
      warning:
        'A categoria foi atualizada, mas a imagem anterior não pôde ser removida do storage.',
    };
  }

  return { status: 'success', message: 'Categoria atualizada com sucesso.' };
}

export type DeleteCategoryResult =
  { status: 'success'; imageCleanup: ImageCleanup } | { status: 'error'; message: string };

export async function deleteCategory(id: string): Promise<DeleteCategoryResult> {
  await requireAdmin();

  const parsedId = z.uuid().safeParse(id);

  if (!parsedId.success) {
    return {
      status: 'error',
      message: 'Categoria inválida. Atualize a página e tente novamente.',
    };
  }

  let result: Awaited<ReturnType<typeof deleteCategoryUseCase>>;

  try {
    result = await deleteCategoryUseCase(parsedId.data);
  } catch (error) {
    console.error('[categories] failed to delete category', error);

    if (isDomainError(error)) {
      if (error.code === 'CATEGORY_NOT_FOUND' || error.code === 'CATEGORY_HAS_PRODUCTS') {
        return { status: 'error', message: error.message };
      }
    }

    return {
      status: 'error',
      message: 'Não foi possível excluir a categoria. Tente novamente.',
    };
  }

  updateTag('categories');
  revalidatePath('/dashboard/categories');
  revalidatePath('/category/[slug]', 'page');

  return { status: 'success', imageCleanup: result.imageCleanup };
}

/**
 * Deletes an image uploaded in the form that was never persisted (dialog
 * cancelled or replaced by another upload).
 */
export async function deleteCategoryDraftImage(publicUrl: string): Promise<{ success: boolean }> {
  await requireAdmin();

  try {
    return { success: await deleteCategoryDraftImageUseCase(publicUrl) };
  } catch (error) {
    console.error('[categories] failed to delete draft category image', { publicUrl, error });

    return { success: false };
  }
}

export type CreateCategoryUploadUrlResult =
  | { success: true; uploadUrl: string; fields: Record<string, string>; publicUrl: string }
  | { success: false; error: string };

export async function createCategoryUploadUrl(input: {
  fileName: string;
  contentType: string;
  size: number;
}): Promise<CreateCategoryUploadUrlResult> {
  await requireAdmin();

  const parsed = uploadUrlSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      error: 'Arquivo inválido. Envie uma imagem JPG, PNG ou WebP de até 5 MB.',
    };
  }

  try {
    const { uploadUrl, fields, publicUrl } = await createCategoryUploadUrlUseCase({
      contentType: parsed.data.contentType,
      size: parsed.data.size,
    });

    return { success: true, uploadUrl, fields, publicUrl };
  } catch (error) {
    console.error('[categories] failed to create upload URL', error);

    return {
      success: false,
      error: 'Não foi possível preparar o upload. Tente novamente.',
    };
  }
}
