import { describe, expect, it } from 'vitest';

import { canTransition, parseOrderStatus } from './order-status';

describe('order status state machine', () => {
  it('allows pending orders to be paid, failed or canceled', () => {
    expect(canTransition('PENDING', 'PAID')).toBe(true);
    expect(canTransition('PENDING', 'FAILED')).toBe(true);
    expect(canTransition('PENDING', 'CANCELED')).toBe(true);
    expect(canTransition('PENDING', 'REFUNDED')).toBe(false);
  });

  it('treats paid orders as terminal except for refund', () => {
    expect(canTransition('PAID', 'REFUNDED')).toBe(true);
    expect(canTransition('PAID', 'FAILED')).toBe(false);
    expect(canTransition('PAID', 'CANCELED')).toBe(false);
    expect(canTransition('PAID', 'PENDING')).toBe(false);
  });

  it('allows a failed checkout to recover when the retry is paid', () => {
    expect(canTransition('FAILED', 'PAID')).toBe(true);
    expect(canTransition('FAILED', 'CANCELED')).toBe(false);
  });

  it('keeps canceled and refunded orders terminal', () => {
    expect(canTransition('CANCELED', 'PAID')).toBe(false);
    expect(canTransition('CANCELED', 'FAILED')).toBe(false);
    expect(canTransition('REFUNDED', 'PAID')).toBe(false);
  });

  it('parses known statuses and ignores unknown values', () => {
    expect(parseOrderStatus(' paid ')).toBe('PAID');
    expect(parseOrderStatus('unknown')).toBeUndefined();
    expect(parseOrderStatus(undefined)).toBeUndefined();
  });
});
