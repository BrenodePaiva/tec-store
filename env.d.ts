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

    // # Public store URL used for Stripe Checkout return URLs (falls back to BETTER_AUTH_URL)
    APP_URL?: string;

    // # Google OAuth (https://console.cloud.google.com/apis/credentials)
    // # Redirect URI: http://localhost:3000/api/auth/callback/google
    GOOGLE_CLIENT_ID: string;
    GOOGLE_CLIENT_SECRET: string;

    // # Stripe
    STRIPE_SECRET_KEY: string;
    STRIPE_WEBHOOK_SECRET: string;

    // # AWS S3 (category/product image uploads)
    AWS_REGION: string;
    AWS_ACCESS_KEY_ID?: string;
    AWS_SECRET_ACCESS_KEY?: string;
    AWS_S3_BUCKET: string;
    // # Prefix (pasta) dentro do bucket para as imagens de categoria, ex.: tec-store
    AWS_S3_UPLOAD_PREFIX?: string;
    // # Optional public base URL (CloudFront/custom domain). Falls back to the bucket URL.
    AWS_S3_PUBLIC_BASE_URL?: string;

    // # -----------------------------------------------------------------------------
    // # GitHub Actions — deploy na Vercel e crons (referência)
    // # Estes valores NÃO são validados nem lidos pela aplicação em runtime: configure
    // # em Settings → Secrets and variables → Actions no repositório do GitHub
    // # (VERCEL_TOKEN, VERCEL_ORG_ID, VERCEL_PROJECT_ID, DATABASE_URL e CRON_SECRET
    // # como secrets; PROD_URL como variable).
    // # -----------------------------------------------------------------------------
    // # Token da Vercel CLI (https://vercel.com/account/tokens) — secret
    VERCEL_TOKEN: string;
    // # IDs do projeto Vercel (veja .vercel/project.json após `vercel link`) — secrets
    VERCEL_ORG_ID: string;
    VERCEL_PROJECT_ID: string;

    // # URL pública da loja chamada pelo workflow de crons — variable PROD_URL
    PROD_URL: string;
  }
}
