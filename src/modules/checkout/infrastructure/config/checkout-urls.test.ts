import { describe, expect, it } from 'vitest';

import { resolveCheckoutUrls } from './checkout-urls';

describe('resolveCheckoutUrls', () => {
  it('derives success and cancel URLs from APP_URL', () => {
    expect(
      resolveCheckoutUrls({
        APP_URL: 'https://store.test/',
        BETTER_AUTH_URL: 'https://auth.test',
      }),
    ).toEqual({
      successUrl: 'https://store.test/checkout/success?session_id={CHECKOUT_SESSION_ID}',
      cancelUrl: 'https://store.test/checkout/cancel',
    });
  });

  it('falls back to BETTER_AUTH_URL when APP_URL is missing', () => {
    expect(
      resolveCheckoutUrls({
        APP_URL: '   ',
        BETTER_AUTH_URL: 'http://localhost:3000',
      }),
    ).toEqual({
      successUrl: 'http://localhost:3000/checkout/success?session_id={CHECKOUT_SESSION_ID}',
      cancelUrl: 'http://localhost:3000/checkout/cancel',
    });
  });

  it('rejects missing or malformed base URLs', () => {
    expect(() => resolveCheckoutUrls({})).toThrowError(/configurada/i);
    expect(() => resolveCheckoutUrls({ APP_URL: 'not-a-url' })).toThrowError(/inválida/i);
    expect(() => resolveCheckoutUrls({ APP_URL: 'ftp://store.test' })).toThrowError(/inválida/i);
  });
});
