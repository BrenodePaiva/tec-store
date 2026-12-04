export const IMAGE_MAX_SIZE = 5 * 1024 * 1024;

export const IMAGE_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export type ImageContentType = (typeof IMAGE_CONTENT_TYPES)[number];

export const PRODUCT_MAX_IMAGES = 8;

/** @deprecated Use the generic `IMAGE_MAX_SIZE` constant. */
export const CATEGORY_IMAGE_MAX_SIZE = IMAGE_MAX_SIZE;

/** @deprecated Use the generic `IMAGE_CONTENT_TYPES` constant. */
export const CATEGORY_IMAGE_CONTENT_TYPES = IMAGE_CONTENT_TYPES;

/** @deprecated Use the generic `ImageContentType` type. */
export type CategoryImageContentType = ImageContentType;

export type ImageCleanup = 'deleted' | 'skipped' | 'failed';
