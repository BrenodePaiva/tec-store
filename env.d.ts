declare namespace NodeJS {
  interface ProcessEnv {
    // # Connection string for PostgreSQL.
    // # Requires PostgreSQL >= 15.

    DATABASE_URL: string;
    // # Connection string used by the Prisma CLI (migrations/introspection).
    // # Falls back to DATABASE_URL when omitted.
    DIRECT_URL?: string;

    // # Better Auth
    BETTER_AUTH_SECRET: string;
    BETTER_AUTH_URL: string;

    // # Google OAuth (https://console.cloud.google.com/apis/credentials)
    // # Redirect URI: http://localhost:3000/api/auth/callback/google
    GOOGLE_CLIENT_ID: string;
    GOOGLE_CLIENT_SECRET: string;

    // # Stripe
    STRIPE_SECRET_KEY: string;
    STRIPE_WEBHOOK_SECRET: string;
    NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: string;

    // # AWS S3 (category/product image uploads)
    AWS_REGION: string;
    AWS_ACCESS_KEY_ID?: string;
    AWS_SECRET_ACCESS_KEY?: string;
    AWS_S3_BUCKET: string;
    // # Prefix (pasta) dentro do bucket para as imagens de categoria, ex.: tec-store
    AWS_S3_UPLOAD_PREFIX?: string;
    // # Optional public base URL (CloudFront/custom domain). Falls back to the bucket URL.
    AWS_S3_PUBLIC_BASE_URL?: string;
  }
}
