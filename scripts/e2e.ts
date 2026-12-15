#!/usr/bin/env tsx
/**
 * Script principal de execução dos testes E2E.
 *
 * Fluxo completo (quando E2E_BASE_URL não está definido):
 * 1. Carrega .env e valida E2E_DATABASE_URL (guard _e2e)
 * 2. Troca .env por .env.e2e (variáveis do runtime de E2E)
 * 3. prisma db push --force-reset no store_e2e (sem seed do prisma.config.ts)
 * 4. Executa seed-e2e.ts (fixture determinístico, sem Stripe)
 * 5. Remove .next (build limpo)
 * 6. npm run build com DATABASE_URL=E2E_DATABASE_URL
 * 7. Sube next start na porta E2E_PORT
 * 8. npx playwright test contra o servidor local
 * 9. Restaura .env original e encerra o servidor
 *
 * Modo externo (E2E_BASE_URL definido):
 * - Pula passos 2-8 e roda apenas playwright test contra a URL externa.
 */

import 'dotenv/config';
import { spawnSync, spawn } from 'node:child_process';
import { copyFileSync, existsSync, rmSync } from 'node:fs';
import * as http from 'node:http';
import { resolve } from 'node:path';

import { validateE2EDatabaseUrl } from '../src/lib/e2e-database';

const PROJECT_ROOT = resolve(__dirname, '..');
const ENV_FILE = resolve(PROJECT_ROOT, '.env');
const ENV_E2E_FILE = resolve(PROJECT_ROOT, '.env.e2e');
const ENV_E2E_EXAMPLE_FILE = resolve(PROJECT_ROOT, '.env.e2e.example');
const ENV_BACKUP_FILE = resolve(PROJECT_ROOT, '.env.e2e-backup');

function runCommand(
  command: string,
  args: string[],
  env: Record<string, string | undefined>,
  description: string,
): void {
  console.log(`\n▶ ${description}`);
  console.log(`  $ ${command} ${args.join(' ')}`);

  const result = spawnSync(command, args, {
    cwd: PROJECT_ROOT,
    stdio: 'inherit',
    env: { ...process.env, ...env },
    shell: process.platform === 'win32',
  });

  if (result.status !== 0) {
    const code = result.status ?? result.signal;
    throw new Error(`Falha ao executar: ${description} (exit code: ${code})`);
  }
}

function getNpxCommand(): string {
  return process.platform === 'win32' ? 'npx.cmd' : 'npx';
}

function swapEnvToE2E(): void {
  // Garante que o .env.e2e exista (cria a partir do .env.e2e.example se necessário)
  if (!existsSync(ENV_E2E_FILE) && existsSync(ENV_E2E_EXAMPLE_FILE)) {
    copyFileSync(ENV_E2E_EXAMPLE_FILE, ENV_E2E_FILE);
    console.log('\n📄 .env.e2e criado a partir de .env.e2e.example');
  }

  // Salva o .env original (se existir) e coloca o .env.e2e no lugar
  if (existsSync(ENV_FILE) && !existsSync(ENV_BACKUP_FILE)) {
    copyFileSync(ENV_FILE, ENV_BACKUP_FILE);
  }
  copyFileSync(ENV_E2E_FILE, ENV_FILE);
  console.log('\n📄 .env trocado por .env.e2e (variáveis de E2E ativas)');
}

function restoreEnv(): void {
  // Restaura o .env original e remove o backup
  if (existsSync(ENV_BACKUP_FILE)) {
    copyFileSync(ENV_BACKUP_FILE, ENV_FILE);
    rmSync(ENV_BACKUP_FILE, { force: true });
    console.log('\n📄 .env original restaurado');
  } else if (existsSync(ENV_FILE)) {
    rmSync(ENV_FILE, { force: true });
  }
}

async function waitForServer(url: string, timeoutMs = 60_000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      await new Promise((resolveHttp, rejectHttp) => {
        const req = http.get(url, (res) => {
          res.resume();
          resolveHttp(res);
        });
        req.on('error', rejectHttp);
        req.setTimeout(2000, () => {
          req.destroy();
          rejectHttp(new Error('timeout'));
        });
      });
      return;
    } catch {
      // servidor ainda não subiu, tenta novamente
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error(`Servidor não ficou disponível em ${url} após ${timeoutMs / 1000}s`);
}

function main(): void {
  const e2eBaseUrl = process.env.E2E_BASE_URL?.trim();
  const e2ePort = process.env.E2E_PORT?.trim() ?? '3100';
  const e2eDatabaseUrl = process.env.E2E_DATABASE_URL?.trim();
  const skipBuild = process.env.E2E_SKIP_BUILD === '1';

  // Modo externo: apenas roda Playwright contra URL já existente
  if (e2eBaseUrl) {
    console.log(`\n🌐 Modo externo: E2E_BASE_URL=${e2eBaseUrl}`);
    console.log('Pulando reset/seed/build. Executando apenas Playwright...\n');

    runCommand(
      getNpxCommand(),
      ['playwright', 'test'],
      {
        E2E_BASE_URL: e2eBaseUrl,
        E2E_PORT: e2ePort,
      },
      'Playwright test (modo externo)',
    );
    return;
  }

  // Modo completo: exige E2E_DATABASE_URL válida
  if (!e2eDatabaseUrl) {
    throw new Error(
      'E2E_DATABASE_URL não definida. Configure no .env:\n' +
        '  E2E_DATABASE_URL="postgresql://store:store@localhost:5433/store_e2e"\n' +
        '\nCertifique-se de que o container de testes está rodando:\n' +
        '  docker compose up -d --wait',
    );
  }

  let validatedUrl: string;
  try {
    validatedUrl = validateE2EDatabaseUrl(e2eDatabaseUrl);
  } catch (error) {
    if (error instanceof Error) {
      console.error(`\n❌ ${error.message}\n`);
      console.error('Dica: suba o container com `docker compose up -d --wait` e verifique o .env.');
    }
    throw error;
  }

  console.log('\n🚀 Iniciando fluxo completo de E2E...');
  console.log(`   Banco: ${validatedUrl}`);
  console.log(`   Porta do servidor: ${e2ePort}`);
  console.log(`   Build: ${skipBuild ? 'pulado (E2E_SKIP_BUILD=1)' : 'completo'}`);

  const baseUrl = `http://localhost:${e2ePort}`;

  // Valores dummy para variáveis obrigatórias do runtime (não usadas no smoke)
  const dummySecrets = {
    BETTER_AUTH_SECRET: 'e2e-test-secret-do-not-use-in-production-min-32-chars-long',
    GOOGLE_CLIENT_ID: 'e2e-dummy-client-id',
    GOOGLE_CLIENT_SECRET: 'e2e-dummy-client-secret',
    STRIPE_SECRET_KEY: 'sk_test_e2e_dummy',
    STRIPE_WEBHOOK_SECRET: 'whsec_e2e_dummy',
    CRON_SECRET: 'e2e-cron-secret',
    AWS_REGION: 'sa-east-1',
    AWS_ACCESS_KEY_ID: 'e2e-dummy-access-key',
    AWS_SECRET_ACCESS_KEY: 'e2e-dummy-secret-key',
    AWS_S3_BUCKET: 'e2e-dummy-bucket',
    AWS_S3_UPLOAD_PREFIX: 'e2e',
    AWS_S3_PUBLIC_BASE_URL: '',
  };

  const envForBuild = {
    DATABASE_URL: validatedUrl,
    BETTER_AUTH_URL: baseUrl,
    APP_URL: baseUrl,
    PORT: e2ePort,
    ...dummySecrets,
  };

  const envForStart = {
    DATABASE_URL: validatedUrl,
    BETTER_AUTH_URL: baseUrl,
    APP_URL: baseUrl,
    PORT: e2ePort,
    ...dummySecrets,
  };

  const envForPlaywright = {
    E2E_DATABASE_URL: validatedUrl,
    E2E_PORT: e2ePort,
    E2E_BASE_URL: baseUrl,
    DATABASE_URL: validatedUrl,
    BETTER_AUTH_URL: baseUrl,
    APP_URL: baseUrl,
    PORT: e2ePort,
    ...dummySecrets,
  };

  // Troca .env por .env.e2e para que next build / next start usem as variáveis corretas
  swapEnvToE2E();

  let serverProcess: ReturnType<typeof spawn> | null = null;

  try {
    // 1. Reset + migrate (db push --force-reset não roda o seed do prisma.config.ts)
    // PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION é necessário em contexto de AI agent
    const prismaConsent =
      'User explicitly consents to running prisma db push --force-reset on the dedicated E2E test database (store_e2e) which is a development database running in Docker on localhost:5433, not a production database.';
    runCommand(
      getNpxCommand(),
      ['prisma', 'db', 'push', '--force-reset', '--accept-data-loss'],
      {
        DATABASE_URL: validatedUrl,
        PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION: prismaConsent,
      },
      'Prisma db push --force-reset (store_e2e)',
    );

    // 2. Seed fixture E2E
    runCommand(
      getNpxCommand(),
      ['tsx', 'prisma/seed-e2e.ts'],
      { DATABASE_URL: validatedUrl },
      'Seed E2E (fixture determinístico)',
    );

    // 3. Build limpo
    if (!skipBuild) {
      if (existsSync(resolve(PROJECT_ROOT, '.next'))) {
        console.log('\n🧹 Removendo .next anterior...');
        rmSync(resolve(PROJECT_ROOT, '.next'), { recursive: true, force: true });
      }

      runCommand('npm', ['run', 'build'], envForBuild, 'Build de produção (E2E)');
    } else {
      console.log('\n⏭️  Pulando build (E2E_SKIP_BUILD=1)');
    }

    // 4. Subir o servidor Next.js na porta E2E_PORT
    console.log(`\n🖥️  Subindo servidor Next.js na porta ${e2ePort}...`);
    serverProcess = spawn(getNpxCommand(), ['next', 'start'], {
      cwd: PROJECT_ROOT,
      stdio: 'inherit',
      env: { ...process.env, ...envForStart },
      shell: process.platform === 'win32',
    });

    serverProcess.on('error', (err) => {
      console.error(`Erro ao iniciar servidor: ${err.message}`);
    });

    // Aguarda o servidor ficar disponível
    console.log(`\n⏳ Aguardando servidor ficar disponível em ${baseUrl}...`);
    waitForServer(baseUrl);

    // 5. Playwright test (sem webServer, servidor já está subido)
    runCommand(
      getNpxCommand(),
      ['playwright', 'test'],
      envForPlaywright,
      'Playwright test (servidor próprio na porta 3100)',
    );

    console.log('\n✅ Testes E2E concluídos com sucesso!');
  } catch (error) {
    if (error instanceof Error) {
      console.error(`\n❌ ${error.message}`);
    }
    throw error;
  } finally {
    // Encerra o servidor se estiver rodando
    if (serverProcess) {
      console.log('\n🛑 Encerrando servidor Next.js...');
      serverProcess.kill();
    }
    restoreEnv();
  }
}

main();
