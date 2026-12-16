import { describe, expect, it } from 'vitest';

import {
  addMoney,
  formatMoney,
  formatMoneyInput,
  money,
  moneyToMajorUnits,
  multiplyMoney,
  parseBrlToCents,
  subtractMoney,
  sumMoney,
  zeroMoney,
} from '@/shared/domain/money';

describe('money', () => {
  it('rounds the amount to integer cents', () => {
    expect(money(199.6)).toEqual({ amount: 200, currency: 'BRL' });
    expect(money(-199.6)).toEqual({ amount: -200, currency: 'BRL' });
  });

  it('rejects non-finite amounts', () => {
    expect(() => money(Number.NaN)).toThrow(TypeError);
    expect(() => money(Number.POSITIVE_INFINITY)).toThrow(TypeError);
  });

  it('adds and subtracts values of the same currency', () => {
    expect(addMoney(money(1050), money(250))).toEqual({ amount: 1300, currency: 'BRL' });
    expect(subtractMoney(money(1050), money(250))).toEqual({ amount: 800, currency: 'BRL' });
  });

  it('refuses to mix currencies', () => {
    expect(() => addMoney(money(100), { amount: 100, currency: 'USD' as never })).toThrow(
      TypeError,
    );
  });

  it('multiplies by integer quantities', () => {
    expect(multiplyMoney(money(1999), 3)).toEqual({ amount: 5997, currency: 'BRL' });
  });

  it('sums a list starting from zero', () => {
    expect(sumMoney([money(100), money(250), money(25)])).toEqual({
      amount: 375,
      currency: 'BRL',
    });
    expect(sumMoney([])).toEqual(zeroMoney());
  });

  it('formats cents as BRL currency', () => {
    // Intl uses a non-breaking space between the symbol and the value.
    expect(formatMoney(money(199990))).toBe('R$\u00a01.999,90');
    expect(formatMoney(money(0))).toBe('R$\u00a00,00');
  });
});

describe('parseBrlToCents', () => {
  it('parses Brazilian formatted values', () => {
    expect(parseBrlToCents('R$ 1.234,56')).toBe(123456);
    expect(parseBrlToCents('19,90')).toBe(1990);
    expect(parseBrlToCents('0,5')).toBe(50);
  });

  it('parses plain decimal and integer values', () => {
    expect(parseBrlToCents('1234.56')).toBe(123456);
    expect(parseBrlToCents('650')).toBe(65000);
    expect(parseBrlToCents('1.234')).toBe(123400);
  });

  it('rejects empty and malformed values', () => {
    expect(parseBrlToCents('')).toBeNull();
    expect(parseBrlToCents('abc')).toBeNull();
    expect(parseBrlToCents('-10')).toBeNull();
    expect(parseBrlToCents('10,999')).toBeNull();
  });

  it('provides display helpers for inputs and charts without changing cents', () => {
    expect(formatMoneyInput(money(19990))).toBe('199,90');
    expect(formatMoneyInput(money(5))).toBe('0,05');
    expect(moneyToMajorUnits(money(19990))).toBe(199.9);
  });
});
