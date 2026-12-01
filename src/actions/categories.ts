'use server';

import { revalidatePath, updateTag } from 'next/cache';

import { z } from 'zod';

import { requireAdmin } from '@/lib/auth-guard';
import { prisma } from '@/lib/prisma';
import {
  CATEGORY_IMAGE_CONTENT_TYPES,
  CATEGORY_IMAGE_MAX_SIZE,
  createPresignedCategoryImageUpload,
  deleteCategoryImage,
  isCategoryImageUrl,
} from '@/lib/s3';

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
  imageUrl: z
    .string()
    .url('Informe uma URL válida.')
    .refine(isCategoryImageUrl, 'A imagem precisa ter sido enviada pela loja.')
    .optional(),
});

const updateCategorySchema = categoryFieldsSchema.extend({
  imageUrl: z.string().url('Informe uma URL válida.').optional(),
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

function hasPrismaErrorCode(error: unknown, code: string): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === code;
}

function isUniqueConstraintError(error: unknown): boolean {
  return hasPrismaErrorCode(error, 'P2002');
}

export type ImageCleanup = 'deleted' | 'skipped' | 'failed';

/**
 * Removes an image from the bucket after the database no longer references it.
 * Must only be called *after* the DB change so a failure can never leave a
 * category pointing to a deleted object. Shared URLs are preserved.
 */
async function cleanupCategoryImage(imageUrl: string | null): Promise<ImageCleanup> {
  if (!imageUrl || !isCategoryImageUrl(imageUrl)) {
    return 'skipped';
  }

  const stillInUse = await prisma.category.findFirst({
    where: { imageUrl },
    select: { id: true },
  });

  if (stillInUse) {
    return 'skipped';
  }

  try {
    return (await deleteCategoryImage(imageUrl)) ? 'deleted' : 'skipped';
  } catch (error) {
    console.error('[categories] failed to delete category image from S3', { imageUrl, error });

    return 'failed';
  }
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

  const { name, slug, description, imageUrl } = parsed.data;

  const existingCategory = await prisma.category.findUnique({
    where: { slug },
    select: { id: true },
  });

  if (existingCategory) {
    return {
      status: 'error',
      message: 'Já existe uma categoria com este slug.',
      fieldErrors: { slug: 'Já existe uma categoria com este slug.' },
    };
  }

  try {
    await prisma.category.create({
      data: {
        name,
        slug,
        description: description ?? null,
        imageUrl: imageUrl ?? null,
      },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return {
        status: 'error',
        message: 'Já existe uma categoria com este slug.',
        fieldErrors: { slug: 'Já existe uma categoria com este slug.' },
      };
    }

    console.error('[categories] failed to create category', error);

    return {
      status: 'error',
      message: 'Não foi possível criar a categoria. Tente novamente.',
    };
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

  const currentCategory = await prisma.category.findUnique({
    where: { id: parsedId.data },
    select: { id: true, slug: true, imageUrl: true },
  });

  if (!currentCategory) {
    return {
      status: 'error',
      message: 'Categoria não encontrada. Atualize a página e tente novamente.',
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

  const { name, slug, description, imageUrl } = parsed.data;

  // Images uploaded before the S3 storage existed (e.g. seeded categories) may
  // point elsewhere. Only validate the URL when the user actually changes it.
  if (imageUrl && imageUrl !== currentCategory.imageUrl && !isCategoryImageUrl(imageUrl)) {
    return {
      status: 'error',
      message: 'Revise os campos destacados.',
      fieldErrors: { imageUrl: 'A imagem precisa ter sido enviada pela loja.' },
    };
  }

  const existingCategory = await prisma.category.findUnique({
    where: { slug },
    select: { id: true },
  });

  if (existingCategory && existingCategory.id !== currentCategory.id) {
    return {
      status: 'error',
      message: 'Já existe uma categoria com este slug.',
      fieldErrors: { slug: 'Já existe uma categoria com este slug.' },
    };
  }

  try {
    await prisma.category.update({
      where: { id: currentCategory.id },
      data: {
        name,
        slug,
        description: description ?? null,
        imageUrl: imageUrl ?? null,
      },
    });
  } catch (error) {
    if (isUniqueConstraintError(error)) {
      return {
        status: 'error',
        message: 'Já existe uma categoria com este slug.',
        fieldErrors: { slug: 'Já existe uma categoria com este slug.' },
      };
    }

    console.error('[categories] failed to update category', error);

    return {
      status: 'error',
      message: 'Não foi possível atualizar a categoria. Tente novamente.',
    };
  }

  const imageCleanup =
    imageUrl !== currentCategory.imageUrl
      ? await cleanupCategoryImage(currentCategory.imageUrl)
      : 'skipped';

  updateTag('categories');
  revalidatePath('/dashboard/categories');

  if (slug !== currentCategory.slug) {
    revalidatePath('/category/[slug]', 'page');
  }

  if (imageCleanup === 'failed') {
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

  const category = await prisma.category.findUnique({
    where: { id: parsedId.data },
    select: {
      id: true,
      imageUrl: true,
      _count: { select: { products: true } },
    },
  });

  if (!category) {
    return {
      status: 'error',
      message: 'Categoria não encontrada. Atualize a página e tente novamente.',
    };
  }

  if (category._count.products > 0) {
    return {
      status: 'error',
      message: `Esta categoria possui ${category._count.products} produto(s) vinculado(s). Remova ou mova os produtos antes de excluir.`,
    };
  }

  try {
    await prisma.category.delete({ where: { id: category.id } });
  } catch (error) {
    if (hasPrismaErrorCode(error, 'P2003')) {
      return {
        status: 'error',
        message:
          'Esta categoria possui produtos vinculados. Remova ou mova os produtos antes de excluir.',
      };
    }

    if (hasPrismaErrorCode(error, 'P2025')) {
      // Already removed by someone else — the desired end state is reached.
      return { status: 'success', imageCleanup: 'skipped' };
    }

    console.error('[categories] failed to delete category', error);

    return {
      status: 'error',
      message: 'Não foi possível excluir a categoria. Tente novamente.',
    };
  }

  const imageCleanup = await cleanupCategoryImage(category.imageUrl);

  updateTag('categories');
  revalidatePath('/dashboard/categories');
  revalidatePath('/category/[slug]', 'page');

  return { status: 'success', imageCleanup };
}

/**
 * Deletes an image uploaded in the form that was never persisted (dialog
 * cancelled or replaced by another upload). Refuses URLs already referenced by
 * a category so a lost response can never remove a live image.
 */
export async function deleteCategoryDraftImage(publicUrl: string): Promise<{ success: boolean }> {
  await requireAdmin();

  if (!isCategoryImageUrl(publicUrl)) {
    return { success: false };
  }

  const inUse = await prisma.category.findFirst({
    where: { imageUrl: publicUrl },
    select: { id: true },
  });

  if (inUse) {
    return { success: false };
  }

  try {
    return { success: await deleteCategoryImage(publicUrl) };
  } catch (error) {
    console.error('[categories] failed to delete draft category image', { publicUrl, error });

    return { success: false };
  }
}

export type CreateCategoryUploadUrlResult =
  { success: true; uploadUrl: string; publicUrl: string } | { success: false; error: string };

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
    const { uploadUrl, publicUrl } = await createPresignedCategoryImageUpload(
      parsed.data.contentType,
    );

    return { success: true, uploadUrl, publicUrl };
  } catch (error) {
    console.error('[categories] failed to create upload URL', error);

    return {
      success: false,
      error: 'Não foi possível preparar o upload. Tente novamente.',
    };
  }
}
