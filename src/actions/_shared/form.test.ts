import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { DomainError } from '@/shared/domain/errors';

import {
  createSlugSchema,
  createUploadUrlSchema,
  getFieldErrors,
  readOptionalString,
  toDomainFormError,
  toFormNumber,
} from './form';

describe('shared form action helpers', () => {
  it('trims optional strings and returns undefined for blank/non-string values', () => {
    expect(readOptionalString('  text  ')).toBe('text');
    expect(readOptionalString('   ')).toBeUndefined();
    expect(readOptionalString(null)).toBeUndefined();
  });

  it('parses localized form numbers and leaves non-strings untouched', () => {
    expect(toFormNumber('10,5')).toBe(10.5);
    expect(toFormNumber('')).toBeUndefined();
    expect(toFormNumber(7)).toBe(7);
    expect(toFormNumber(null)).toBeNull();
  });

  it('returns the first error message per field', () => {
    const schema = z.object({
      name: z.string().min(2, 'too short'),
      price: z.string().refine(() => false, 'invalid price'),
    });
    const parsed = schema.safeParse({ name: 'a', price: '0' });

    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      expect(getFieldErrors<'name' | 'price'>(parsed.error)).toEqual({
        name: 'too short',
        price: 'invalid price',
      });
    }
  });

  it('builds shared slug and upload schemas', () => {
    expect(createSlugSchema(60).safeParse('my-slug').success).toBe(true);
    expect(createSlugSchema(60).safeParse('My Slug').success).toBe(false);

    const upload = createUploadUrlSchema(['image/png'] as const, 1024);
    expect(
      upload.safeParse({ fileName: 'a.png', contentType: 'image/png', size: 10 }).success,
    ).toBe(true);
    expect(
      upload.safeParse({ fileName: 'a.png', contentType: 'image/jpeg', size: 10 }).success,
    ).toBe(false);
    expect(
      upload.safeParse({ fileName: 'a.png', contentType: 'image/png', size: 2048 }).success,
    ).toBe(false);
  });

  it('maps domain errors to generic form state using code rules', () => {
    const rules = {
      SLUG_TAKEN: { field: 'slug' as const },
      IMAGE_NOT_MANAGED: { field: 'imageUrl' as const, message: 'Revise os campos.' },
    };

    expect(
      toDomainFormError(new DomainError('SLUG_TAKEN', 'Slug em uso'), rules, 'fallback'),
    ).toEqual({
      status: 'error',
      message: 'Slug em uso',
      fieldErrors: { slug: 'Slug em uso' },
    });
    expect(
      toDomainFormError(new DomainError('IMAGE_NOT_MANAGED', 'Imagem inválida'), rules, 'fallback'),
    ).toEqual({
      status: 'error',
      message: 'Revise os campos.',
      fieldErrors: { imageUrl: 'Imagem inválida' },
    });
    expect(toDomainFormError(new Error('boom'), rules, 'fallback')).toEqual({
      status: 'error',
      message: 'fallback',
    });
  });
});
