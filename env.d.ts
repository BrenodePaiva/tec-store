declare namespace NodeJS {
  interface ProcessEnv {
    // # Connection string for PostgreSQL.
    // # Requires PostgreSQL >= 15.

    DATABASE_URL: string;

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
  }
}
