import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const state = vi.hoisted(() => ({
  env: {
    AWS_REGION: 'sa-east-1',
    AWS_S3_BUCKET: 'test-bucket',
    AWS_ACCESS_KEY_ID: 'test-key',
    AWS_SECRET_ACCESS_KEY: 'test-secret',
    AWS_S3_UPLOAD_PREFIX: 'uploads',
    AWS_S3_PUBLIC_BASE_URL: undefined as string | undefined,
  },
}));

vi.mock('@/lib/env', () => ({
  getServerEnv: () => state.env,
}));

import { s3CategoryImageStorage } from './s3-category-image-storage';

describe('s3 image storage URL hardening and upload policy', () => {
  it('accepts only URLs under the managed origin and upload prefix', () => {
    state.env.AWS_S3_PUBLIC_BASE_URL = 'https://cdn.test/media';

    expect(s3CategoryImageStorage.isManagedUrl('https://cdn.test/media/uploads/a.png')).toBe(true);
    expect(s3CategoryImageStorage.isManagedUrl('https://cdn.test/uploads/a.png')).toBe(false);
    expect(s3CategoryImageStorage.isManagedUrl('https://example.com/media/uploads/a.png')).toBe(
      false,
    );
    expect(
      s3CategoryImageStorage.isManagedUrl('https://cdn.test/media/uploads/../secret.png'),
    ).toBe(false);
    expect(
      s3CategoryImageStorage.isManagedUrl('https://cdn.test/media/uploads/%2e%2e/secret.png'),
    ).toBe(false);
    expect(s3CategoryImageStorage.isManagedUrl('https://cdn.test/media/uploads-evil/a.png')).toBe(
      false,
    );
  });

  it('returns false when deleting a non-managed URL', async () => {
    await expect(s3CategoryImageStorage.delete('https://example.com/image.png')).resolves.toBe(
      false,
    );
  });

  it('creates a presigned POST policy enforcing size and content type', async () => {
    state.env.AWS_S3_PUBLIC_BASE_URL = undefined;

    const upload = await s3CategoryImageStorage.createPresignedUpload({
      contentType: 'image/png',
      size: 1024,
    });

    expect(upload.uploadUrl).toBe('https://test-bucket.s3.sa-east-1.amazonaws.com/');
    expect(upload.publicUrl).toMatch(
      /^https:\/\/test-bucket\.s3\.sa-east-1\.amazonaws\.com\/uploads\/.+\.png$/,
    );
    expect(upload.fields['Content-Type']).toBe('image/png');
    expect(upload.fields.key).toMatch(/^uploads\/.+\.png$/);

    const policy = JSON.parse(
      Buffer.from(upload.fields.Policy ?? upload.fields.policy ?? '', 'base64').toString('utf8'),
    ) as { conditions: unknown[] };
    expect(policy.conditions).toContainEqual(['content-length-range', 1, 5 * 1024 * 1024]);
    expect(policy.conditions).toContainEqual(['eq', '$Content-Type', 'image/png']);
  });
});
