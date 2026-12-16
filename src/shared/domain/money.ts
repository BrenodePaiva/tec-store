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

export const moneyToMajorUnits = (value: Money): number => value.amount / 100;

/** Formats integer cents for masked decimal inputs such as `19990` -> `199,90`. */
export const formatMoneyInput = (value: Money): string =>
  (value.amount / 100).toFixed(2).replace('.', ',');

export const formatMoney = (value: Money, locale = 'pt-BR'): string =>
  moneyToMajorUnits(value).toLocaleString(locale, {
    style: 'currency',
    currency: value.currency,
  });

/**
 * Parses user input in Brazilian format (`1.234,56`) or plain decimal
 * (`1234.56`) into integer cents. Returns `null` for invalid values.
 */
export const parseBrlToCents = (value: string): number | null => {
  const cleaned = value.replace(/R\$/gi, '').replace(/\s/g, '');

  if (!cleaned) {
    return null;
  }

  let normalized: string;

  if (cleaned.includes(',')) {
    normalized = cleaned.replace(/\./g, '').replace(',', '.');
  } else {
    const parts = cleaned.split('.');
    const decimals = parts.at(-1) ?? '';

    normalized =
      parts.length > 1 && decimals.length <= 2
        ? `${parts.slice(0, -1).join('')}.${decimals}`
        : cleaned.replace(/\./g, '');
  }

  if (!/^\d+(?:\.\d{1,2})?$/.test(normalized)) {
    return null;
  }

  const amount = Math.round(Number(normalized) * 100);

  return Number.isSafeInteger(amount) ? amount : null;
};
