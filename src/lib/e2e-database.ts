/**
 * Guard de segurança para o banco de testes E2E.
 * Garante que apenas bancos com sufixo `_e2e` possam ser resetados/migrados
 * pelos scripts de E2E, prevenindo acidentes com o banco de desenvolvimento.
 */

export class E2EDatabaseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'E2EDatabaseError';
  }
}

/**
 * Valida e normaliza a URL do banco de dados E2E.
 *
 * Requisitos:
 * - Protocolo deve ser `postgres:` ou `postgresql:`
 * - Pathname (nome do banco) não pode ser vazio
 * - Nome do banco deve terminar em `_e2e`
 *
 * @param url - URL bruta do banco (ex: `postgresql://user:pass@host:5433/store_e2e`)
 * @returns URL normalizada com protocolo `postgresql:`
 * @throws {E2EDatabaseError} Se a URL não atender aos critérios de segurança
 */
export function validateE2EDatabaseUrl(url: string): string {
  let parsed: URL;

  try {
    parsed = new URL(url);
  } catch {
    throw new E2EDatabaseError(
      'E2E_DATABASE_URL inválida: não é uma URL válida. ' +
        'Use o formato postgresql://user:password@host:port/database_name',
    );
  }

  const protocol = parsed.protocol.replace(/:$/, '');
  if (protocol !== 'postgres' && protocol !== 'postgresql') {
    throw new E2EDatabaseError(
      `E2E_DATABASE_URL inválida: protocolo "${protocol}" não suportado. ` +
        'Use "postgres:" ou "postgresql:".',
    );
  }

  const dbName = parsed.pathname.replace(/^\//, '');
  if (!dbName) {
    throw new E2EDatabaseError(
      'E2E_DATABASE_URL inválida: nome do banco ausente na URL. ' +
        'Exemplo correto: postgresql://store:store@localhost:5433/store_e2e',
    );
  }

  if (!dbName.endsWith('_e2e')) {
    throw new E2EDatabaseError(
      `E2E_DATABASE_URL inválida: o banco "${dbName}" não termina em "_e2e". ` +
        'Por segurança, os scripts de E2E só aceitam bancos dedicados terminados em "_e2e". ' +
        'Verifique seu .env e use o compose.yaml (banco: store_e2e).',
    );
  }

  // Normalizar para postgresql:
  parsed.protocol = 'postgresql:';
  return parsed.toString();
}
