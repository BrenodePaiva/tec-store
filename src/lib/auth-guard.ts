import 'server-only';

import { headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';

import { auth } from '@/lib/auth';

export async function getSession() {
  // O Better Auth valida `expiresAt` com `new Date()`, o que bloqueia o prerender.
  // Adiar a leitura até o request evita o erro `blocking-prerender-current-time`.
  await connection();

  return auth.api.getSession({
    headers: await headers(),
  });
}

export async function requireAdmin() {
  const session = await getSession();

  if (!session) {
    redirect('/login?callbackUrl=/dashboard');
  }

  if (session.user.role !== 'admin') {
    notFound();
  }

  return session;
}
