import { describe, expect, it } from 'vitest';

import { money } from '@/shared/domain/money';

import { toMoney } from './mappers';

describe('catalog prisma mappers', () => {
  it('maps integer centavos directly to Money without float conversion', () => {
    expect(toMoney(19990)).toEqual(money(19990));
    expect(toMoney(0)).toEqual(money(0));
  });
});
