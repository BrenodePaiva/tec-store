export const CATEGORY_IMAGE_MAX_SIZE = 5 * 1024 * 1024;

export const CATEGORY_IMAGE_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export type CategoryImageContentType = (typeof CATEGORY_IMAGE_CONTENT_TYPES)[number];

export type ImageCleanup = 'deleted' | 'skipped' | 'failed';
