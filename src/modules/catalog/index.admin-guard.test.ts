import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  countAdmin: vi.fn(),
  findAdmin: vi.fn(),
  findAdminList: vi.fn(),
  findOptions: vi.fn(),
}));

vi.mock('@/lib/auth-guard', () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock('./infrastructure/prisma/prisma-product-repository', () => ({
  prismaProductRepository: {
    countAdmin: mocks.countAdmin,
    findAdmin: mocks.findAdmin,
  },
}));
vi.mock('./infrastructure/prisma/prisma-category-repository', () => ({
  prismaCategoryRepository: {
    findAdminList: mocks.findAdminList,
    findOptions: mocks.findOptions,
  },
}));
vi.mock('./infrastructure/prisma/prisma-stripe-sync-outbox-repository', () => ({
  prismaStripeSyncOutboxRepository: {},
}));
vi.mock('./infrastructure/s3/s3-category-image-storage', () => ({
  s3CategoryImageStorage: {},
}));
vi.mock('./infrastructure/stripe/stripe-catalog-gateway', () => ({
  stripeCatalogGateway: {},
}));

import { getAdminCategories, getAdminCategoryOptions, getAdminProducts } from './index';

describe('catalog admin queries authorization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockRejectedValue(new Error('NEXT_REDIRECT'));
  });

  it('does not query products when the caller is not an admin', async () => {
    await expect(getAdminProducts()).rejects.toThrow('NEXT_REDIRECT');

    expect(mocks.requireAdmin).toHaveBeenCalled();
    expect(mocks.countAdmin).not.toHaveBeenCalled();
    expect(mocks.findAdmin).not.toHaveBeenCalled();
  });

  it('does not query categories or options when the caller is not an admin', async () => {
    await expect(getAdminCategories()).rejects.toThrow('NEXT_REDIRECT');
    await expect(getAdminCategoryOptions()).rejects.toThrow('NEXT_REDIRECT');

    expect(mocks.requireAdmin).toHaveBeenCalledTimes(2);
    expect(mocks.findAdminList).not.toHaveBeenCalled();
    expect(mocks.findOptions).not.toHaveBeenCalled();
  });
});
