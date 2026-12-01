import 'server-only';

import { DeleteObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { randomUUID } from 'node:crypto';

export const CATEGORY_IMAGE_MAX_SIZE = 5 * 1024 * 1024;

export const CATEGORY_IMAGE_CONTENT_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

export type CategoryImageContentType = (typeof CATEGORY_IMAGE_CONTENT_TYPES)[number];

const extensionByContentType: Record<CategoryImageContentType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const UPLOAD_URL_EXPIRES_IN_SECONDS = 60 * 5;

let cachedClient: S3Client | null = null;

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`${name} is not set`);
  }

  return value;
}

function getS3Client(): S3Client {
  if (!cachedClient) {
    const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
    const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();

    cachedClient = new S3Client({
      region: requireEnv('AWS_REGION'),
      // Presigned PUTs must not carry the SDK's default empty-body CRC32
      // checksum, otherwise the real upload body fails validation.
      requestChecksumCalculation: 'WHEN_REQUIRED',
      ...(accessKeyId && secretAccessKey ? { credentials: { accessKeyId, secretAccessKey } } : {}),
    });
  }

  return cachedClient;
}

function getPublicBaseUrl(): string {
  const explicitBaseUrl = process.env.AWS_S3_PUBLIC_BASE_URL?.trim().replace(/\/+$/, '');

  if (explicitBaseUrl) {
    return explicitBaseUrl;
  }

  return `https://${requireEnv('AWS_S3_BUCKET')}.s3.${requireEnv('AWS_REGION')}.amazonaws.com`;
}

export function getS3PublicUrl(key: string): string {
  return `${getPublicBaseUrl()}/${key}`;
}

/** Prefix (pasta) dentro do bucket usado nas chaves de upload. */
function getUploadPrefix(): string {
  const envPrefix = process.env.AWS_S3_UPLOAD_PREFIX?.trim();

  return envPrefix ? envPrefix.replace(/\/+$/, '') : 'uploads';
}

/**
 * Extracts the bucket key for a category image URL. Returns `null` when the URL is
 * not an object under our category upload prefix (e.g. legacy seed images).
 */
export function getCategoryImageKey(value: string): string | null {
  try {
    const baseUrl = new URL(`${getPublicBaseUrl()}/`);
    const url = new URL(value);
    const prefix = getUploadPrefix();
    const uploadPath = `${baseUrl.pathname}${prefix}/`;

    if (url.origin !== baseUrl.origin || !url.pathname.startsWith(uploadPath)) {
      return null;
    }

    return url.pathname.slice(baseUrl.pathname.length);
  } catch {
    return null;
  }
}

/** Whether the URL points to an object under our category upload prefix. */
export function isCategoryImageUrl(value: string): boolean {
  return getCategoryImageKey(value) !== null;
}

/**
 * Deletes a category image from the bucket. Returns `false` when the URL is not
 * managed by us (nothing to delete). S3 errors are propagated so callers can
 * decide how to handle the inconsistency and log it.
 */
export async function deleteCategoryImage(value: string): Promise<boolean> {
  const key = getCategoryImageKey(value);

  if (!key) {
    return false;
  }

  await getS3Client().send(
    new DeleteObjectCommand({
      Bucket: requireEnv('AWS_S3_BUCKET'),
      Key: key,
    }),
  );

  return true;
}

export async function createPresignedCategoryImageUpload(contentType: CategoryImageContentType) {
  const key = `${getUploadPrefix()}/${randomUUID()}.${extensionByContentType[contentType]}`;

  const command = new PutObjectCommand({
    Bucket: requireEnv('AWS_S3_BUCKET'),
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(getS3Client(), command, {
    expiresIn: UPLOAD_URL_EXPIRES_IN_SECONDS,
  });

  return { key, uploadUrl, publicUrl: getS3PublicUrl(key) };
}
