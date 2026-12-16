import 'server-only';

import { DeleteObjectCommand, ListObjectsV2Command, S3Client } from '@aws-sdk/client-s3';
import { createPresignedPost } from '@aws-sdk/s3-presigned-post';
import { randomUUID } from 'node:crypto';

import { getServerEnv } from '@/lib/env';
import type {
  ImageStorage,
  ManagedObject,
  PresignedUpload,
} from '@/modules/catalog/application/ports/image-storage';
import { IMAGE_MAX_SIZE, type CategoryImageContentType } from '@/modules/catalog/domain/image';

const extensionByContentType: Record<CategoryImageContentType, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const UPLOAD_URL_EXPIRES_IN_SECONDS = 60 * 5;

let cachedClient: S3Client | null = null;

function getS3Client(): S3Client {
  if (!cachedClient) {
    const serverEnv = getServerEnv();

    cachedClient = new S3Client({
      region: serverEnv.AWS_REGION,
      ...(serverEnv.AWS_ACCESS_KEY_ID && serverEnv.AWS_SECRET_ACCESS_KEY
        ? {
            credentials: {
              accessKeyId: serverEnv.AWS_ACCESS_KEY_ID,
              secretAccessKey: serverEnv.AWS_SECRET_ACCESS_KEY,
            },
          }
        : {}),
    });
  }

  return cachedClient;
}

function getPublicBaseUrl(): string {
  const serverEnv = getServerEnv();
  const explicitBaseUrl = serverEnv.AWS_S3_PUBLIC_BASE_URL?.replace(/\/+$/, '');

  if (explicitBaseUrl) {
    return explicitBaseUrl;
  }

  return `https://${serverEnv.AWS_S3_BUCKET}.s3.${serverEnv.AWS_REGION}.amazonaws.com`;
}

/** Prefix (pasta) dentro do bucket usado nas chaves de upload. */
function getUploadPrefix(): string {
  const envPrefix = getServerEnv().AWS_S3_UPLOAD_PREFIX;

  return envPrefix ? envPrefix.replace(/\/+$/, '') : 'uploads';
}

/**
 * Extracts the bucket key for a managed image URL. Returns `null` when the URL is
 * not an object under our upload prefix (e.g. legacy seed images), contains path
 * traversal segments, or points to another origin/base path.
 */
function getManagedKey(value: string): string | null {
  try {
    const baseUrl = new URL(`${getPublicBaseUrl()}/`);
    const url = new URL(value);
    const prefix = getUploadPrefix();
    const uploadPath = `${baseUrl.pathname}${prefix}/`;

    if (url.origin !== baseUrl.origin || !url.pathname.startsWith(uploadPath)) {
      return null;
    }

    const key = url.pathname.slice(baseUrl.pathname.length);
    const decodedKey = decodeURIComponent(key);

    if (
      !key.startsWith(`${prefix}/`) ||
      decodedKey.split('/').includes('..') ||
      decodedKey.includes('\\') ||
      decodedKey.includes('\0')
    ) {
      return null;
    }

    return key;
  } catch {
    return null;
  }
}

export const s3CategoryImageStorage: ImageStorage = {
  isManagedUrl(value) {
    return getManagedKey(value) !== null;
  },

  async createPresignedUpload({ contentType }): Promise<PresignedUpload> {
    const serverEnv = getServerEnv();
    const key = `${getUploadPrefix()}/${randomUUID()}.${extensionByContentType[contentType]}`;
    const { url, fields } = await createPresignedPost(getS3Client(), {
      Bucket: serverEnv.AWS_S3_BUCKET,
      Key: key,
      Expires: UPLOAD_URL_EXPIRES_IN_SECONDS,
      Fields: {
        'Content-Type': contentType,
      },
      Conditions: [
        ['content-length-range', 1, IMAGE_MAX_SIZE],
        ['eq', '$Content-Type', contentType],
      ],
    });

    return {
      uploadUrl: url,
      fields,
      publicUrl: `${getPublicBaseUrl()}/${key}`,
    };
  },

  async listManagedObjects(): Promise<ManagedObject[]> {
    const serverEnv = getServerEnv();
    const baseUrl = getPublicBaseUrl();
    const prefix = `${getUploadPrefix()}/`;
    const objects: ManagedObject[] = [];
    let continuationToken: string | undefined;

    do {
      const response = await getS3Client().send(
        new ListObjectsV2Command({
          Bucket: serverEnv.AWS_S3_BUCKET,
          Prefix: prefix,
          ...(continuationToken ? { ContinuationToken: continuationToken } : {}),
        }),
      );

      for (const item of response.Contents ?? []) {
        if (!item.Key || !item.LastModified) continue;

        objects.push({
          key: item.Key,
          url: `${baseUrl}/${item.Key}`,
          lastModified: item.LastModified,
        });
      }

      continuationToken = response.IsTruncated ? response.NextContinuationToken : undefined;
    } while (continuationToken);

    return objects;
  },

  async delete(value) {
    const key = getManagedKey(value);

    if (!key) {
      return false;
    }

    await getS3Client().send(
      new DeleteObjectCommand({
        Bucket: getServerEnv().AWS_S3_BUCKET,
        Key: key,
      }),
    );

    return true;
  },
};
