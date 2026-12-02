import { Suspense } from 'react';

import type { Metadata } from 'next';

import LoginForm from '@/app/(admin)/login/components/login-form';

export const metadata: Metadata = {
  title: 'Entrar',
};

export default function LoginPage() {
  return (
    <div className="flex min-h-svh items-center justify-center p-6">
      <Suspense fallback={null}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
