import { defineConfig, devices } from '@playwright/test';
import 'dotenv/config';

/**
 * E2E suite. Runs against a real app instance and PostgreSQL database with demo
 * data (see README). Stripe checkout is not exercised here; redirect/session
 * behaviour is covered by Vitest use-case tests with fake gateways.
 *
 * O servidor Next.js é subido pelo `scripts/e2e.ts` (fluxo `test:e2e`) ou pelo
 * desenvolvedor (fluxo `test:e2e:only`). Quando `E2E_BASE_URL` está definido,
 * roda contra deploy/preview externo. O `webServer` é intencionalmente
 * deixado como undefined para evitar subir um segundo servidor na mesma porta.
 */
const e2ePort = process.env.E2E_PORT ?? '3100';
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${e2ePort}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: {
    baseURL,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: process.env.E2E_BASE_URL ? undefined : undefined,
});
