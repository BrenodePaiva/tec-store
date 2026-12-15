import { NextRequest } from 'next/server';

import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  constructEvent: vi.fn(),
  handleStripeEvent: vi.fn(),
  getServerEnv: vi.fn(() => ({ STRIPE_WEBHOOK_SECRET: 'whsec_test' })),
}));

vi.mock('@/lib/env', () => ({
  getServerEnv: mocks.getServerEnv,
}));

vi.mock('@/lib/stripe', () => ({
  stripe: {
    webhooks: {
      constructEvent: mocks.constructEvent,
    },
  },
}));

vi.mock('@/modules/orders', () => ({
  handleStripeEvent: mocks.handleStripeEvent,
}));

import { POST } from './route';

const makeRequest = (signature?: string) =>
  new NextRequest('http://localhost/api/stripe/webhook', {
    method: 'POST',
    body: JSON.stringify({ id: 'evt_1' }),
    headers: signature ? { 'stripe-signature': signature } : undefined,
  });

describe('POST /api/stripe/webhook', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getServerEnv.mockReturnValue({ STRIPE_WEBHOOK_SECRET: 'whsec_test' });
  });

  it('returns 400 when the signature header is missing', async () => {
    const response = await POST(makeRequest());

    expect(response.status).toBe(400);
    expect(mocks.handleStripeEvent).not.toHaveBeenCalled();
  });

  it('returns 400 when signature verification fails', async () => {
    mocks.constructEvent.mockImplementation(() => {
      throw new Error('bad signature');
    });
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await POST(makeRequest('invalid'));

    expect(response.status).toBe(400);
    expect(mocks.handleStripeEvent).not.toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it('delegates valid events to the orders use case and returns 200', async () => {
    const event = { id: 'evt_1', type: 'checkout.session.completed' };
    mocks.constructEvent.mockReturnValue(event);
    mocks.handleStripeEvent.mockResolvedValue({ outcome: 'processed', orderId: 'order-1' });
    const consoleInfo = vi.spyOn(console, 'info').mockImplementation(() => {});

    const response = await POST(makeRequest('valid'));

    expect(response.status).toBe(200);
    expect(mocks.handleStripeEvent).toHaveBeenCalledWith(event);
    const record = JSON.parse(String(consoleInfo.mock.calls[0]?.[0])) as Record<string, unknown>;
    expect(record).toMatchObject({
      flow: 'webhook',
      eventId: 'evt_1',
      eventType: 'checkout.session.completed',
      orderId: 'order-1',
      outcome: 'processed',
    });
    consoleInfo.mockRestore();
  });

  it('returns 500 when the handler throws so Stripe retries', async () => {
    mocks.constructEvent.mockReturnValue({ id: 'evt_1', type: 'checkout.session.completed' });
    mocks.handleStripeEvent.mockRejectedValue(new Error('db down'));
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    const response = await POST(makeRequest('valid'));

    expect(response.status).toBe(500);
    consoleError.mockRestore();
  });
});
