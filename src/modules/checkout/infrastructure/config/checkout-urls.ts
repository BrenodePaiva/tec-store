import { DomainError } from '@/shared/domain/errors';

import type { CheckoutUrls } from '../../application/use-cases/create-checkout-session';

type CheckoutUrlEnv = {
  APP_URL?: string;
  BETTER_AUTH_URL?: string;
};

function normalizeBaseUrl(raw: string | undefined): string {
  const value = raw?.trim();

  if (!value) {
    throw new DomainError(
      'CHECKOUT_SESSION_FAILED',
      'A URL pública da loja não está configurada (APP_URL ou BETTER_AUTH_URL).',
    );
  }

  let parsed: URL;

  try {
    parsed = new URL(value);
  } catch {
    throw new DomainError(
      'CHECKOUT_SESSION_FAILED',
      'A URL pública da loja é inválida. Verifique APP_URL ou BETTER_AUTH_URL.',
    );
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new DomainError(
      'CHECKOUT_SESSION_FAILED',
      'A URL pública da loja é inválida. Verifique APP_URL ou BETTER_AUTH_URL.',
    );
  }

  return value.replace(/\/+$/, '');
}

/**
 * Return URLs are always derived from trusted server configuration, never from
 * the client request, preventing open-redirect abuse on Stripe Checkout.
 */
export function resolveCheckoutUrls(env: CheckoutUrlEnv = process.env): CheckoutUrls {
  const baseUrl = normalizeBaseUrl(env.APP_URL?.trim() || env.BETTER_AUTH_URL);

  return {
    successUrl: `${baseUrl}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
    cancelUrl: `${baseUrl}/checkout/cancel`,
  };
}
