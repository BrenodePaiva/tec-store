'use server';

import { revalidatePath, updateTag } from 'next/cache';

import { z } from 'zod';

import { requireAdmin } from '@/lib/auth-guard';
import { archiveProductInStripe, syncProductToStripe } from '@/lib/stripe-sync';
import {
  IMAGE_CONTENT_TYPES,
  IMAGE_MAX_SIZE,
  PRODUCT_MAX_IMAGES,
  createProduct as createProductUseCase,
  createProductUploadUrl as createProductUploadUrlUseCase,
  deleteProduct as deleteProductUseCase,
  deleteProductDraftImage as deleteProductDraftImageUseCase,
  updateProduct as updateProductUseCase,
  type ImageCleanup,
} from '@/modules/catalog';
import { isDomainError } from '@/shared/domain/errors';
import { money, parseBrlToCents } from '@/shared/domain/money';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export type ProductFormField =
  | 'name'
  | 'slug'
  | 'description'
  | 'basePrice'
  | 'discountPercentage'
  | 'stock'
  | 'categoryId'
  | 'images';

export type ProductFormState = {
  status: 'idle' | 'success' | 'error';
  message?: string;
  fieldErrors?: Partial<Record<ProductFormField, string>>;
  /** Non-blocking issue after a successful save (e.g. failed Stripe sync). */
  warning?: string;
};

const productImageSchema = z.object({
  imageUrl: z.url('Informe uma URL válida.'),
  alt: z.string().trim().max(140, 'Use no máximo 140 caracteres.').nullish(),
  isPrimary: z.boolean(),
});

const productImagesSchema = z
  .array(productImageSchema)
  .min(1, 'Adicione ao menos uma imagem.')
  .max(PRODUCT_MAX_IMAGES, `Adicione no máximo ${PRODUCT_MAX_IMAGES} imagens.`)
  .refine(
    (images) => images.filter((image) => image.isPrimary).length === 1,
    'Defina apenas uma imagem como principal.',
  );

const toFormNumber = (value: unknown) => {
  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();

  return trimmed === '' ? undefined : Number(trimmed.replace(',', '.'));
};

const discountPercentageSchema = z.preprocess(
  toFormNumber,
  z
    .number({ error: 'Informe um desconto válido.' })
    .int('Informe um desconto válido.')
    .min(0, 'Use um valor entre 0 e 100.')
    .max(100, 'Use um valor entre 0 e 100.'),
);

const stockSchema = z.preprocess(
  toFormNumber,
  z
    .number({ error: 'Informe um estoque válido.' })
    .int('Informe um estoque válido.')
    .min(0, 'O estoque não pode ser negativo.'),
);

const productFieldsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Informe ao menos 2 caracteres.')
    .max(100, 'Use no máximo 100 caracteres.'),
  slug: z
    .string()
    .trim()
    .min(2, 'Informe ao menos 2 caracteres.')
    .max(100, 'Use no máximo 100 caracteres.')
    .regex(SLUG_PATTERN, 'Use apenas letras minúsculas, números e hífens.'),
  description: z.string().trim().max(2000, 'Use no máximo 2000 caracteres.').optional(),
  basePrice: z
    .string()
    .trim()
    .min(1, 'Informe o preço.')
    .refine((value) => parseBrlToCents(value) !== null, 'Informe um preço válido.')
    .refine((value) => (parseBrlToCents(value) ?? 0) > 0, 'O preço deve ser maior que zero.'),
  discountPercentage: discountPercentageSchema,
  stock: stockSchema,
  categoryId: z.uuid('Selecione uma categoria.'),
  isActive: z.enum(['true', 'false']),
  images: productImagesSchema,
});

const createProductSchema = productFieldsSchema;

const updateProductSchema = productFieldsSchema.extend({
  id: z.uuid('Produto inválido. Feche o formulário e tente novamente.'),
});

const uploadUrlSchema = z.object({
  fileName: z.string().trim().min(1).max(255),
  contentType: z.enum(IMAGE_CONTENT_TYPES),
  size: z.number().int().positive().max(IMAGE_MAX_SIZE),
});

function readOptionalString(value: FormDataEntryValue | null): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : undefined;
}

function readImagesField(value: FormDataEntryValue | null): unknown[] | null {
  if (typeof value !== 'string' || value.length === 0) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(value);

    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function getFieldErrors(error: z.ZodError): Partial<Record<ProductFormField, string>> {
  const fieldErrors: Partial<Record<ProductFormField, string>> = {};

  for (const issue of error.issues) {
    const field = issue.path[0];

    if (typeof field === 'string' && !(field in fieldErrors)) {
      fieldErrors[field as ProductFormField] = issue.message;
    }
  }

  return fieldErrors;
}

function toProductFormError(error: unknown): ProductFormState {
  if (isDomainError(error)) {
    if (error.code === 'SLUG_TAKEN') {
      return {
        status: 'error',
        message: error.message,
        fieldErrors: { slug: error.message },
      };
    }

    if (error.code === 'CATEGORY_NOT_FOUND') {
      return {
        status: 'error',
        message: error.message,
        fieldErrors: { categoryId: error.message },
      };
    }

    if (error.code === 'PRODUCT_NOT_FOUND') {
      return { status: 'error', message: error.message };
    }

    if (error.code === 'IMAGE_NOT_MANAGED' || error.code === 'INVALID_PRODUCT_DATA') {
      return {
        status: 'error',
        message: 'Revise os campos destacados.',
        fieldErrors: { images: error.message },
      };
    }
  }

  return {
    status: 'error',
    message: 'Não foi possível salvar o produto. Tente novamente.',
  };
}

export async function createProduct(
  _prevState: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  await requireAdmin();

  const images = readImagesField(formData.get('images'));

  if (!images) {
    return {
      status: 'error',
      message: 'Revise os campos destacados.',
      fieldErrors: { images: 'Não foi possível ler as imagens. Tente novamente.' },
    };
  }

  const parsed = createProductSchema.safeParse({
    name: formData.get('name') ?? '',
    slug: formData.get('slug') ?? '',
    description: readOptionalString(formData.get('description')),
    basePrice: formData.get('basePrice') ?? '',
    discountPercentage: formData.get('discountPercentage') ?? '0',
    stock: formData.get('stock') ?? '0',
    categoryId: formData.get('categoryId') ?? '',
    isActive: formData.get('isActive') ?? 'false',
    images,
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Revise os campos destacados.',
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  const basePriceInCents = parseBrlToCents(parsed.data.basePrice);

  if (basePriceInCents === null) {
    return {
      status: 'error',
      message: 'Revise os campos destacados.',
      fieldErrors: { basePrice: 'Informe um preço válido.' },
    };
  }

  let product: Awaited<ReturnType<typeof createProductUseCase>>;

  try {
    product = await createProductUseCase({
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description ?? null,
      basePrice: money(basePriceInCents),
      discountPercentage: parsed.data.discountPercentage,
      stock: parsed.data.stock,
      isActive: parsed.data.isActive === 'true',
      categoryId: parsed.data.categoryId,
      images: parsed.data.images.map((image) => ({
        imageUrl: image.imageUrl,
        alt: image.alt ?? null,
        isPrimary: image.isPrimary,
      })),
    });
  } catch (error) {
    console.error('[products] failed to create product', error);

    return toProductFormError(error);
  }

  updateTag('products');
  updateTag('categories');
  revalidatePath('/dashboard/products');
  revalidatePath('/');
  revalidatePath('/category/[slug]', 'page');
  revalidatePath('/product/[slug]', 'page');

  try {
    await syncProductToStripe(product.id);
  } catch (error) {
    console.error('[products] failed to sync product with Stripe', {
      productId: product.id,
      error,
    });

    return {
      status: 'success',
      message: 'Produto criado com sucesso.',
      warning:
        'O produto foi criado, mas não foi possível sincronizá-lo com o Stripe. Sincronize novamente mais tarde.',
    };
  }

  return { status: 'success', message: 'Produto criado com sucesso.' };
}

export async function updateProduct(
  _prevState: ProductFormState,
  formData: FormData,
): Promise<ProductFormState> {
  await requireAdmin();

  const images = readImagesField(formData.get('images'));

  if (!images) {
    return {
      status: 'error',
      message: 'Revise os campos destacados.',
      fieldErrors: { images: 'Não foi possível ler as imagens. Tente novamente.' },
    };
  }

  const parsed = updateProductSchema.safeParse({
    id: formData.get('id') ?? '',
    name: formData.get('name') ?? '',
    slug: formData.get('slug') ?? '',
    description: readOptionalString(formData.get('description')),
    basePrice: formData.get('basePrice') ?? '',
    discountPercentage: formData.get('discountPercentage') ?? '0',
    stock: formData.get('stock') ?? '0',
    categoryId: formData.get('categoryId') ?? '',
    isActive: formData.get('isActive') ?? 'false',
    images,
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Revise os campos destacados.',
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  const basePriceInCents = parseBrlToCents(parsed.data.basePrice);

  if (basePriceInCents === null) {
    return {
      status: 'error',
      message: 'Revise os campos destacados.',
      fieldErrors: { basePrice: 'Informe um preço válido.' },
    };
  }

  let result: Awaited<ReturnType<typeof updateProductUseCase>>;

  try {
    result = await updateProductUseCase({
      id: parsed.data.id,
      name: parsed.data.name,
      slug: parsed.data.slug,
      description: parsed.data.description ?? null,
      basePrice: money(basePriceInCents),
      discountPercentage: parsed.data.discountPercentage,
      stock: parsed.data.stock,
      isActive: parsed.data.isActive === 'true',
      categoryId: parsed.data.categoryId,
      images: parsed.data.images.map((image) => ({
        imageUrl: image.imageUrl,
        alt: image.alt ?? null,
        isPrimary: image.isPrimary,
      })),
    });
  } catch (error) {
    console.error('[products] failed to update product', error);

    return toProductFormError(error);
  }

  updateTag('products');
  updateTag('categories');
  revalidatePath('/dashboard/products');
  revalidatePath('/');
  revalidatePath('/category/[slug]', 'page');
  revalidatePath('/product/[slug]', 'page');

  const warnings: string[] = [];

  if (result.imageCleanup === 'failed') {
    warnings.push(
      'O produto foi atualizado, mas algumas imagens antigas não puderam ser removidas do storage.',
    );
  }

  try {
    await syncProductToStripe(result.product.id);
  } catch (error) {
    console.error('[products] failed to sync product with Stripe', {
      productId: result.product.id,
      error,
    });

    warnings.push(
      'O produto foi atualizado, mas não foi possível sincronizá-lo com o Stripe. Sincronize novamente mais tarde.',
    );
  }

  return {
    status: 'success',
    message: 'Produto atualizado com sucesso.',
    ...(warnings.length > 0 ? { warning: warnings.join(' ') } : {}),
  };
}

export type DeleteProductResult =
  | { status: 'success'; imageCleanup: ImageCleanup; warning?: string }
  | { status: 'error'; message: string };

export async function deleteProduct(id: string): Promise<DeleteProductResult> {
  await requireAdmin();

  const parsedId = z.uuid().safeParse(id);

  if (!parsedId.success) {
    return {
      status: 'error',
      message: 'Produto inválido. Atualize a página e tente novamente.',
    };
  }

  let result: Awaited<ReturnType<typeof deleteProductUseCase>>;

  try {
    result = await deleteProductUseCase(parsedId.data);
  } catch (error) {
    console.error('[products] failed to delete product', error);

    if (isDomainError(error) && error.code === 'PRODUCT_NOT_FOUND') {
      return { status: 'error', message: error.message };
    }

    return {
      status: 'error',
      message: 'Não foi possível excluir o produto. Tente novamente.',
    };
  }

  updateTag('products');
  updateTag('categories');
  revalidatePath('/dashboard/products');
  revalidatePath('/dashboard/categories');
  revalidatePath('/');
  revalidatePath('/category/[slug]', 'page');
  revalidatePath('/product/[slug]', 'page');

  const warnings: string[] = [];

  if (result.imageCleanup === 'failed') {
    warnings.push(
      'O produto foi excluído, mas algumas imagens não puderam ser removidas do storage.',
    );
  }

  try {
    await archiveProductInStripe(parsedId.data);
  } catch (error) {
    console.error('[products] failed to archive product in Stripe', {
      productId: parsedId.data,
      error,
    });

    warnings.push(
      'O produto foi excluído, mas não foi possível arquivá-lo no Stripe. Arquive-o manualmente no painel do Stripe.',
    );
  }

  return {
    status: 'success',
    imageCleanup: result.imageCleanup,
    ...(warnings.length > 0 ? { warning: warnings.join(' ') } : {}),
  };
}

/**
 * Deletes an image uploaded in the product form that was never persisted
 * (dialog cancelled or image replaced).
 */
export async function deleteProductDraftImage(publicUrl: string): Promise<{ success: boolean }> {
  await requireAdmin();

  try {
    return { success: await deleteProductDraftImageUseCase(publicUrl) };
  } catch (error) {
    console.error('[products] failed to delete draft product image', { publicUrl, error });

    return { success: false };
  }
}

export type CreateProductUploadUrlResult =
  { success: true; uploadUrl: string; publicUrl: string } | { success: false; error: string };

export async function createProductUploadUrl(input: {
  fileName: string;
  contentType: string;
  size: number;
}): Promise<CreateProductUploadUrlResult> {
  await requireAdmin();

  const parsed = uploadUrlSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      error: 'Arquivo inválido. Envie uma imagem JPG, PNG ou WebP de até 5 MB.',
    };
  }

  try {
    const { uploadUrl, publicUrl } = await createProductUploadUrlUseCase({
      contentType: parsed.data.contentType,
    });

    return { success: true, uploadUrl, publicUrl };
  } catch (error) {
    console.error('[products] failed to create upload URL', error);

    return {
      success: false,
      error: 'Não foi possível preparar o upload. Tente novamente.',
    };
  }
}
