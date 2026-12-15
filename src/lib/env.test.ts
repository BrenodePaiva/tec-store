import { describe, expect, it } from 'vitest';

import { parseAssetEnv, parseServerEnv } from './env';
import { parsePublicEnv } from './env-public';

const VALID_ENV = {
  DATABASE_URL: 'postgresql://user:pass@localhost:5432/store',
  BETTER_AUTH_SECRET: 'secret',
  BETTER_AUTH_URL: 'http://localhost:3000',
  GOOGLE_CLIENT_ID: 'google-client',
  GOOGLE_CLIENT_SECRET: 'google-secret',
  STRIPE_SECRET_KEY: 'sk_test_123',
  STRIPE_WEBHOOK_SECRET: 'whsec_123',
  AWS_REGION: 'sa-east-1',
  AWS_S3_BUCKET: 'bucket',
};

describe('server env validation', () => {
  it('parses valid env and trims optional whitespace values', () => {
    const parsed = parseServerEnv({
      ...VALID_ENV,
      APP_URL: '   ',
      CRON_SECRET: '  cron-secret  ',
      AWS_S3_PUBLIC_BASE_URL: '',
    });

    expect(parsed.DATABASE_URL).toBe(VALID_ENV.DATABASE_URL);
    expect(parsed.APP_URL).toBeUndefined();
    expect(parsed.CRON_SECRET).toBe('cron-secret');
    expect(parsed.AWS_S3_PUBLIC_BASE_URL).toBeUndefined();
  });

  it('fails fast listing missing variables', () => {
    expect(() => parseServerEnv({})).toThrowError(/DATABASE_URL/);
    expect(() => parseServerEnv({})).toThrowError(/STRIPE_WEBHOOK_SECRET/);
  });

  it('rejects malformed public URLs with a clear variable name', () => {
    expect(() => parseServerEnv({ ...VALID_ENV, BETTER_AUTH_URL: 'not-a-url' })).toThrowError(
      /BETTER_AUTH_URL/,
    );
    expect(() => parseServerEnv({ ...VALID_ENV, APP_URL: 'ftp://store.test' })).toThrowError(
      /APP_URL/,
    );
  });

  it('parses asset env partially without requiring runtime secrets', () => {
    expect(parseAssetEnv({ AWS_REGION: 'us-east-1' })).toEqual({
      AWS_REGION: 'us-east-1',
    });
    expect(parseAssetEnv({ AWS_S3_PUBLIC_BASE_URL: 'not-a-url' })).toEqual({
      AWS_S3_PUBLIC_BASE_URL: 'not-a-url',
    });
  });
});

describe('public env validation', () => {
  it('allows optional publishable key and trims values', () => {
    expect(parsePublicEnv({})).toEqual({ NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: undefined });
    expect(parsePublicEnv({ NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: ' pk_test ' })).toEqual({
      NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: 'pk_test',
    });
  });
});
