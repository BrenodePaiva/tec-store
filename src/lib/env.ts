import { z } from 'zod';

const requiredString = (name: string) =>
  z
    .string({ error: `${name} is required` })
    .trim()
    .min(1, `${name} is required`);

const optionalString = z.preprocess(
  (value) => (typeof value === 'string' ? value.trim() || undefined : undefined),
  z.string().optional(),
);

const httpUrl = (name: string) =>
  requiredString(name).refine((value) => {
    try {
      const parsed = new URL(value);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  }, `${name} must be a valid http(s) URL`);

const optionalHttpUrl = z.preprocess(
  (value) => (typeof value === 'string' && value.trim().length > 0 ? value.trim() : undefined),
  httpUrl('APP_URL').optional(),
);

export const serverEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).optional(),
  DATABASE_URL: requiredString('DATABASE_URL'),
  DIRECT_URL: optionalString,
  BETTER_AUTH_SECRET: requiredString('BETTER_AUTH_SECRET'),
  BETTER_AUTH_URL: httpUrl('BETTER_AUTH_URL'),
  APP_URL: optionalHttpUrl,
  GOOGLE_CLIENT_ID: requiredString('GOOGLE_CLIENT_ID'),
  GOOGLE_CLIENT_SECRET: requiredString('GOOGLE_CLIENT_SECRET'),
  STRIPE_SECRET_KEY: requiredString('STRIPE_SECRET_KEY'),
  STRIPE_WEBHOOK_SECRET: requiredString('STRIPE_WEBHOOK_SECRET'),
  AWS_REGION: requiredString('AWS_REGION'),
  AWS_ACCESS_KEY_ID: optionalString,
  AWS_SECRET_ACCESS_KEY: optionalString,
  AWS_S3_BUCKET: requiredString('AWS_S3_BUCKET'),
  AWS_S3_UPLOAD_PREFIX: optionalString,
  AWS_S3_PUBLIC_BASE_URL: optionalString,
  CRON_SECRET: optionalString,
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

/** Partial schema for build-time config (e.g. next.config images) without secrets. */
export const assetEnvSchema = z.object({
  AWS_REGION: optionalString,
  AWS_S3_BUCKET: optionalString,
  AWS_S3_PUBLIC_BASE_URL: optionalString,
});

export type AssetEnv = z.infer<typeof assetEnvSchema>;

export function parseServerEnv(source: Record<string, string | undefined>): ServerEnv {
  const result = serverEnvSchema.safeParse(source);

  if (!result.success) {
    const details = result.error.issues
      .map((issue) => `- ${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n');

    throw new Error(`Invalid server environment configuration:\n${details}`);
  }

  return result.data;
}

export function parseAssetEnv(source: Record<string, string | undefined>): AssetEnv {
  const result = assetEnvSchema.safeParse(source);

  return result.success ? result.data : {};
}

let cachedServerEnv: ServerEnv | undefined;

export function getServerEnv(): ServerEnv {
  cachedServerEnv ??= parseServerEnv(process.env);

  return cachedServerEnv;
}

/** Test helper to clear the lazy cache between environment scenarios. */
export function resetServerEnvCache() {
  cachedServerEnv = undefined;
}

export const env = new Proxy({} as ServerEnv, {
  get(_target, property) {
    return getServerEnv()[property as keyof ServerEnv];
  },
});
