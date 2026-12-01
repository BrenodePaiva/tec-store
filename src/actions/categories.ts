'use server';

import { revalidatePath, updateTag } from 'next/cache';

import { z } from 'zod';

import { requireAdmin } from '@/lib/auth-guard';
import { prisma } from '@/lib/prisma';
import {
  CATEGORY_IMAGE_CONTENT_TYPES,
  CATEGORY_IMAGE_MAX_SIZE,
  createPresignedCategoryImageUpload,
  isCategoryImageUrl,
} from '@/lib/s3';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type CategoryFormField = 'name' | 'slug' | 'description' | 'imageUrl';

export type CreateCategoryState = {
  status: 'idle' | 'success' | 'error';
  message?: string;
  fieldErrors?: Partial<Record<CategoryFormField, string>>;
};

const createCategorySchema = z.object({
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
  imageUrl: z
    .url('Informe uma URL válida.')
    .refine(isCategoryImageUrl, 'A imagem precisa ter sido enviada pela loja.')
    .optional(),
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

function isUniqueConstraintError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
}

export async function createCategory(
  _prevState: CreateCategoryState,
  formData: FormData,
): Promise<CreateCategoryState> {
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
