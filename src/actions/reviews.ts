'use server';

import { revalidatePath, updateTag } from 'next/cache';

import { z } from 'zod';

import { requireSession } from '@/lib/auth-guard';
import {
  deleteReview as deleteReviewUseCase,
  saveReview as saveReviewUseCase,
  toggleHelpfulVote as toggleHelpfulVoteUseCase,
} from '@/modules/reviews';
import { isDomainError } from '@/shared/domain/errors';

export type ReviewFormField = 'rating' | 'title' | 'comment';

export type ReviewFormState = {
  status: 'idle' | 'success' | 'error';
  message?: string;
  fieldErrors?: Partial<Record<ReviewFormField, string>>;
};

const reviewSchema = z.object({
  productId: z.uuid('Produto inválido. Atualize a página e tente novamente.'),
  rating: z.coerce
    .number()
    .int('Escolha uma nota de 1 a 5 estrelas.')
    .min(1, 'Escolha uma nota de 1 a 5 estrelas.')
    .max(5, 'Escolha uma nota de 1 a 5 estrelas.'),
  title: z.string().trim().max(80, 'Use no máximo 80 caracteres.').optional(),
  comment: z
    .string()
    .trim()
    .min(10, 'Escreva ao menos 10 caracteres.')
    .max(1000, 'Use no máximo 1000 caracteres.'),
});

function getFieldErrors(error: z.ZodError): Partial<Record<ReviewFormField, string>> {
  const fieldErrors: Partial<Record<ReviewFormField, string>> = {};

  for (const issue of error.issues) {
    const field = issue.path[0];

    if (typeof field === 'string' && !(field in fieldErrors)) {
      fieldErrors[field as ReviewFormField] = issue.message;
    }
  }

  return fieldErrors;
}

function readOptionalString(value: FormDataEntryValue | null): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : undefined;
}

function invalidateReviewData() {
  updateTag('reviews');
  updateTag('products');
  revalidatePath('/product/[slug]', 'page');
  revalidatePath('/orders');
  revalidatePath('/dashboard/reviews');
}

export async function saveReview(
  _prevState: ReviewFormState,
  formData: FormData,
): Promise<ReviewFormState> {
  let session: Awaited<ReturnType<typeof requireSession>>;

  try {
    session = await requireSession();
  } catch {
    return {
      status: 'error',
      message: 'Entre na sua conta para avaliar este produto.',
    };
  }

  const parsed = reviewSchema.safeParse({
    productId: formData.get('productId'),
    rating: formData.get('rating'),
    title: readOptionalString(formData.get('title')),
    comment: formData.get('comment') ?? '',
  });

  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Revise os campos destacados.',
      fieldErrors: getFieldErrors(parsed.error),
    };
  }

  try {
    await saveReviewUseCase({
      productId: parsed.data.productId,
      userId: session.user.id,
      rating: parsed.data.rating,
      title: parsed.data.title,
      comment: parsed.data.comment,
    });
  } catch (error) {
    console.error('[reviews] failed to save review', error);

    if (isDomainError(error)) {
      if (error.code === 'REVIEW_PURCHASE_REQUIRED') {
        return {
          status: 'error',
          message: error.message,
        };
      }

      if (error.code === 'REVIEW_INVALID_DATA') {
        return {
          status: 'error',
          message: 'Revise a nota e o comentário da avaliação.',
        };
      }

      if (error.code === 'PRODUCT_NOT_FOUND') {
        return {
          status: 'error',
          message: error.message,
        };
      }
    }

    return {
      status: 'error',
      message: 'Não foi possível salvar a avaliação. Tente novamente.',
    };
  }

  invalidateReviewData();

  return { status: 'success', message: 'Avaliação salva com sucesso.' };
}

export type DeleteReviewResult = { success: true } | { success: false; message: string };

export async function deleteReview(input: { reviewId: string }): Promise<DeleteReviewResult> {
  let session: Awaited<ReturnType<typeof requireSession>>;

  try {
    session = await requireSession();
  } catch {
    return { success: false, message: 'Entre na sua conta para excluir a avaliação.' };
  }

  const parsed = z.uuid().safeParse(input.reviewId);

  if (!parsed.success) {
    return { success: false, message: 'Avaliação inválida. Atualize a página e tente novamente.' };
  }

  try {
    await deleteReviewUseCase({ reviewId: parsed.data, userId: session.user.id });
  } catch (error) {
    console.error('[reviews] failed to delete review', error);

    if (
      isDomainError(error) &&
      (error.code === 'REVIEW_NOT_FOUND' || error.code === 'REVIEW_FORBIDDEN')
    ) {
      return { success: false, message: error.message };
    }

    return { success: false, message: 'Não foi possível excluir a avaliação. Tente novamente.' };
  }

  invalidateReviewData();

  return { success: true };
}

export type ToggleHelpfulResult =
  { success: true; helpful: boolean; helpfulCount: number } | { success: false; message: string };

export async function toggleHelpfulReview(input: {
  reviewId: string;
}): Promise<ToggleHelpfulResult> {
  let session: Awaited<ReturnType<typeof requireSession>>;

  try {
    session = await requireSession();
  } catch {
    return { success: false, message: 'Entre na sua conta para marcar avaliações como úteis.' };
  }

  const parsed = z.uuid().safeParse(input.reviewId);

  if (!parsed.success) {
    return { success: false, message: 'Avaliação inválida. Atualize a página e tente novamente.' };
  }

  try {
    const result = await toggleHelpfulVoteUseCase({
      reviewId: parsed.data,
      userId: session.user.id,
    });

    invalidateReviewData();

    return { success: true, ...result };
  } catch (error) {
    console.error('[reviews] failed to toggle helpful vote', error);

    if (
      isDomainError(error) &&
      (error.code === 'REVIEW_NOT_FOUND' || error.code === 'REVIEW_FORBIDDEN')
    ) {
      return { success: false, message: error.message };
    }

    return {
      success: false,
      message: 'Não foi possível registrar o voto. Tente novamente.',
    };
  }
}
