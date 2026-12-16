import { z } from 'zod';

import { isDomainError } from '@/shared/domain/errors';

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function createSlugSchema(max = 100) {
  return z
    .string()
    .trim()
    .min(2, 'Informe ao menos 2 caracteres.')
    .max(max, `Use no máximo ${max} caracteres.`)
    .regex(SLUG_PATTERN, 'Use apenas letras minúsculas, números e hífens.');
}

export const toFormNumber = (value: unknown) => {
  if (typeof value !== 'string') {
    return value;
  }

  const trimmed = value.trim();

  return trimmed === '' ? undefined : Number(trimmed.replace(',', '.'));
};

export function readOptionalString(value: FormDataEntryValue | null): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();

  return trimmed.length > 0 ? trimmed : undefined;
}

export function getFieldErrors<TField extends string>(
  error: z.ZodError,
): Partial<Record<TField, string>> {
  const fieldErrors: Partial<Record<TField, string>> = {};

  for (const issue of error.issues) {
    const field = issue.path[0];

    if (typeof field === 'string' && !(field in fieldErrors)) {
      fieldErrors[field as TField] = issue.message;
    }
  }

  return fieldErrors;
}

export function createUploadUrlSchema<TContentType extends readonly [string, ...string[]]>(
  contentTypes: TContentType,
  maxSize: number,
) {
  return z.object({
    fileName: z.string().trim().min(1).max(255),
    contentType: z.enum(contentTypes),
    size: z.number().int().positive().max(maxSize),
  });
}

export const INVALID_UPLOAD_ERROR =
  'Arquivo inválido. Envie uma imagem JPG, PNG ou WebP de até 5 MB.';

type DomainFormErrorRule<TField extends string> = {
  field?: TField;
  /** Overrides the top-level form message; defaults to the DomainError message. */
  message?: string;
};

export function toDomainFormError<TField extends string>(
  error: unknown,
  rules: Record<string, DomainFormErrorRule<TField>>,
  fallbackMessage: string,
): {
  status: 'error';
  message: string;
  fieldErrors?: Partial<Record<TField, string>>;
} {
  if (isDomainError(error)) {
    const rule = rules[error.code];

    if (rule) {
      if (rule.field) {
        return {
          status: 'error',
          message: rule.message ?? error.message,
          fieldErrors: { [rule.field]: error.message } as Partial<Record<TField, string>>,
        };
      }

      return { status: 'error', message: rule.message ?? error.message };
    }
  }

  return { status: 'error', message: fallbackMessage };
}
