import 'server-only';

import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';

import { auth } from '@/lib/auth';
import { ADMIN_ROLE } from '@/shared/domain/roles';

export async function getSession() {
  // O Better Auth valida `expiresAt` com `new Date()`, o que bloqueia o prerender.
  // Adiar a leitura até o request evita o erro `blocking-prerender-current-time`.
  await connection();

  return auth.api.getSession({
    headers: await headers(),
  });
}

export class UnauthorizedError extends Error {
  readonly code = 'UNAUTHENTICATED' as const;

  constructor() {
    super('Não autenticado.');
    this.name = 'UnauthorizedError';
  }
}

/**
 * Returns the authenticated session or throws `UnauthorizedError`. Server
 * actions should catch it and return a structured pt-BR error instead of
 * leaking a framework redirect to the UI.
 */
export async function requireSession() {
  const session = await getSession();

  if (!session?.user) {
    throw new UnauthorizedError();
  }

  return session;
}

export async function requireAdmin() {
  const session = await getSession();

  if (!session) {
    redirect('/login?callbackUrl=/dashboard');
  }

  if (session.user.role !== ADMIN_ROLE) {
    notFound();
  }

  return session;
}
