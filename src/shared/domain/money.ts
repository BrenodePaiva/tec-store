export type Currency = 'BRL';

/**
 * Monetary value stored in minor units (centavos for BRL) to avoid floating
 * point drift. Always keep `amount` as an integer.
 */
export type Money = {
  amount: number;
  currency: Currency;
};

const DEFAULT_CURRENCY: Currency = 'BRL';

const assertFiniteAmount = (amount: number): void => {
  if (!Number.isFinite(amount)) {
    throw new TypeError('Money amount must be a finite number');
  }
};

export const money = (amountInCents: number, currency: Currency = DEFAULT_CURRENCY): Money => {
  assertFiniteAmount(amountInCents);

  return { amount: Math.round(amountInCents), currency };
};

export const zeroMoney = (currency: Currency = DEFAULT_CURRENCY): Money => ({
  amount: 0,
  currency,
});

const assertSameCurrency = (a: Money, b: Money): void => {
  if (a.currency !== b.currency) {
    throw new TypeError(`Cannot operate on different currencies: ${a.currency} and ${b.currency}`);
  }
};

export const addMoney = (a: Money, b: Money): Money => {
  assertSameCurrency(a, b);

  return money(a.amount + b.amount, a.currency);
};

export const subtractMoney = (a: Money, b: Money): Money => {
  assertSameCurrency(a, b);

  return money(a.amount - b.amount, a.currency);
};

export const multiplyMoney = (value: Money, factor: number): Money => {
  assertFiniteAmount(factor);

  return money(value.amount * factor, value.currency);
};

export const sumMoney = (values: readonly Money[], currency: Currency = DEFAULT_CURRENCY): Money =>
  values.reduce((total, value) => addMoney(total, value), zeroMoney(currency));

export const formatMoney = (value: Money, locale = 'pt-BR'): string =>
  (value.amount / 100).toLocaleString(locale, {
    style: 'currency',
    currency: value.currency,
  });
