import { describe, expect, test } from 'vitest';

import { validateE2EDatabaseUrl, E2EDatabaseError } from './e2e-database';

describe('validateE2EDatabaseUrl', () => {
  test('aceita URL válida com banco terminando em _e2e (postgresql)', () => {
    const result = validateE2EDatabaseUrl('postgresql://store:store@localhost:5433/store_e2e');
    expect(result).toBe('postgresql://store:store@localhost:5433/store_e2e');
  });

  test('aceita URL válida com banco terminando em _e2e (postgres)', () => {
    const result = validateE2EDatabaseUrl('postgres://store:store@localhost:5433/store_e2e');
    expect(result).toBe('postgresql://store:store@localhost:5433/store_e2e');
  });

  test('normaliza protocolo postgres para postgresql', () => {
    const result = validateE2EDatabaseUrl('postgres://user:pass@host:5433/meu_banco_e2e');
    expect(result).toBe('postgresql://user:pass@host:5433/meu_banco_e2e');
  });

  test('rejeita URL com banco sem sufixo _e2e', () => {
    expect(() => validateE2EDatabaseUrl('postgresql://store:store@localhost:5433/store')).toThrow(
      E2EDatabaseError,
    );
  });

  test('rejeita URL com banco store_test', () => {
    expect(() =>
      validateE2EDatabaseUrl('postgresql://store:store@localhost:5433/store_test'),
    ).toThrow(E2EDatabaseError);
  });

  test('rejeita URL sem nome de banco', () => {
    expect(() => validateE2EDatabaseUrl('postgresql://store:store@localhost:5433/')).toThrow(
      E2EDatabaseError,
    );
  });

  test('rejeita URL com protocolo inválido', () => {
    expect(() => validateE2EDatabaseUrl('mysql://store:store@localhost:3306/store_e2e')).toThrow(
      E2EDatabaseError,
    );
  });

  test('rejeita string que não é URL', () => {
    expect(() => validateE2EDatabaseUrl('not-a-url')).toThrow(E2EDatabaseError);
  });

  test('rejeita URL com banco vazio (apenas barra)', () => {
    expect(() => validateE2EDatabaseUrl('postgresql://store:store@localhost:5433/')).toThrow(
      E2EDatabaseError,
    );
  });

  test('aceita banco com prefixo personalizado terminado em _e2e', () => {
    const result = validateE2EDatabaseUrl('postgresql://user:pass@host:5433/meu_projeto_e2e');
    expect(result).toBe('postgresql://user:pass@host:5433/meu_projeto_e2e');
  });
});
