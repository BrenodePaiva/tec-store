'use server';

import { revalidatePath, updateTag } from 'next/cache';

import { z } from 'zod';

import { requireAdmin } from '@/lib/auth-guard';
import {
  deleteReviewAsAdmin as deleteReviewAsAdminUseCase,
  deleteStoreReply as deleteStoreReplyUseCase,
  moderateReview as moderateReviewUseCase,
  upsertStoreReply as upsertStoreReplyUseCase,
} from '@/modules/reviews';
import { isDomainError } from '@/shared/domain/errors';

export type AdminReviewActionResult = { success: true } | { success: false; message: string };

export type StoreReplyFormState = {
  status: 'idle' | 'success' | 'error';
  message?: string;
  fieldErrors?: { content?: string };
};

function invalidateReviewData() {
  updateTag('reviews');
  updateTag('products');
  revalidatePath('/product/[slug]', 'page');
  revalidatePath('/orders');
  revalidatePath('/dashboard/reviews');
}

export async function setReviewVisibility(input: {
  reviewId: string;
  status: 'PUBLISHED' | 'HIDDEN';
}): Promise<AdminReviewActionResult> {
  await requireAdmin();

  const parsed = z
    .object({
      reviewId: z.uuid(),
      status: z.enum(['PUBLISHED', 'HIDDEN']),
    })
    .safeParse(input);

  if (!parsed.success) {
    return { success: false, message: 'Avaliação inválida. Atualize a página e tente novamente.' };
  }

  try {
    await moderateReviewUseCase(parsed.data);
  } catch (error) {
    console.error('[reviews] failed to moderate review', error);

    if (isDomainError(error) && error.code === 'REVIEW_NOT_FOUND') {
      return { success: false, message: error.message };
    }

    return { success: false, message: 'Não foi possível atualizar a avaliação. Tente novamente.' };
  }

  invalidateReviewData();

  return { success: true };
}

export async function deleteReviewAsAdmin(input: {
  reviewId: string;
}): Promise<AdminReviewActionResult> {
  await requireAdmin();

  const parsed = z.uuid().safeParse(input.reviewId);

  if (!parsed.success) {
    return { success: false, message: 'Avaliação inválida. Atualize a página e tente novamente.' };
  }

  try {
    await deleteReviewAsAdminUseCase({ reviewId: parsed.data });
  } catch (error) {
    console.error('[reviews] failed to delete review as admin', error);

    if (isDomainError(error) && error.code === 'REVIEW_NOT_FOUND') {
      return { success: false, message: error.message };
    }

    return { success: false, message: 'Não foi possível excluir a avaliação. Tente novamente.' };
  }

  invalidateReviewData();

  return { success: true };
}

export async function saveStoreReply(
  _prevState: StoreReplyFormState,
  formData: FormData,
): Promise<StoreReplyFormState> {
  const session = await requireAdmin();

  const parsed = z
    .object({
      reviewId: z.uuid(),
      content: z
        .string()
        .trim()
        .min(2, 'Escreva ao menos 2 caracteres.')
        .max(1000, 'Use no máximo 1000 caracteres.'),
    })
    .safeParse({
      reviewId: formData.get('reviewId'),
      content: formData.get('content') ?? '',
    });

  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Revise o campo destacado.',
      fieldErrors: {
        ...(parsed.error.issues[0]?.path[0] === 'content'
          ? { content: parsed.error.issues[0].message }
          : {}),
      },
    };
  }

  try {
    await upsertStoreReplyUseCase({
      reviewId: parsed.data.reviewId,
      authorId: session.user.id,
      content: parsed.data.content,
    });
  } catch (error) {
    console.error('[reviews] failed to save store reply', error);

    if (isDomainError(error) && error.code === 'REVIEW_NOT_FOUND') {
      return { status: 'error', message: error.message };
    }

    return {
      status: 'error',
      message: 'Não foi possível salvar a resposta. Tente novamente.',
    };
  }

  invalidateReviewData();

  return { status: 'success', message: 'Resposta salva com sucesso.' };
}

export async function deleteStoreReply(input: {
  reviewId: string;
}): Promise<AdminReviewActionResult> {
  await requireAdmin();

  const parsed = z.uuid().safeParse(input.reviewId);

  if (!parsed.success) {
    return { success: false, message: 'Avaliação inválida. Atualize a página e tente novamente.' };
  }

  try {
    await deleteStoreReplyUseCase({ reviewId: parsed.data });
  } catch (error) {
    console.error('[reviews] failed to delete store reply', error);

    if (
      isDomainError(error) &&
      (error.code === 'REVIEW_NOT_FOUND' || error.code === 'REVIEW_REPLY_NOT_FOUND')
    ) {
      return { success: false, message: error.message };
    }

    return { success: false, message: 'Não foi possível remover a resposta. Tente novamente.' };
  }

  invalidateReviewData();

  return { success: true };
}
