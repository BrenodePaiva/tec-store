export const getPrismaErrorCode = (error: unknown): string | undefined =>
  typeof error === 'object' && error !== null && 'code' in error && typeof error.code === 'string'
    ? error.code
    : undefined;

export const isPrismaErrorCode = (error: unknown, code: string): boolean =>
  getPrismaErrorCode(error) === code;
