import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));

const mocks = vi.hoisted(() => ({
  requireAdmin: vi.fn(),
  findAdmin: vi.fn(),
}));

vi.mock('@/lib/auth-guard', () => ({ requireAdmin: mocks.requireAdmin }));
vi.mock('./infrastructure/prisma/prisma-purchase-verifier', () => ({
  prismaPurchaseVerifier: {},
}));
vi.mock('./infrastructure/prisma/prisma-review-repository', () => ({
  prismaReviewRepository: {
    findAdmin: mocks.findAdmin,
  },
}));

import { getAdminReviews } from './index';

describe('reviews admin query authorization', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.requireAdmin.mockRejectedValue(new Error('NEXT_REDIRECT'));
  });

  it('does not query reviews when the caller is not an admin', async () => {
    await expect(getAdminReviews({ page: 1, pageSize: 10 })).rejects.toThrow('NEXT_REDIRECT');

    expect(mocks.requireAdmin).toHaveBeenCalled();
    expect(mocks.findAdmin).not.toHaveBeenCalled();
  });
});
