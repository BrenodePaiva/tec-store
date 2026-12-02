'use client';

import { useState } from 'react';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';

import { Loader2Icon } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { signIn } from '@/lib/auth-client';

const DEFAULT_CALLBACK_URL = '/dashboard';

function getSafeCallbackUrl(value: string | null) {
  if (!value || !value.startsWith('/') || value.startsWith('//')) {
    return DEFAULT_CALLBACK_URL;
  }

  return value;
}

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="size-4">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.05l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z"
      />
    </svg>
  );
}

const LoginForm = () => {
  const searchParams = useSearchParams();
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const callbackUrl = getSafeCallbackUrl(searchParams.get('callbackUrl'));

  const handleLogin = async () => {
    try {
      setIsPending(true);
      setError(null);
      await signIn.social({ provider: 'google', callbackURL: callbackUrl });
    } catch {
      setError('Não foi possível iniciar o login. Tente novamente.');
      setIsPending(false);
    }
  };

  return (
    <Card className="w-full max-w-sm">
      <CardHeader className="text-center">
        <CardTitle className="text-lg">FSW Store</CardTitle>
        <CardDescription>Acesse o painel administrativo com sua conta Google.</CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-3">
        <Button className="w-full" disabled={isPending} onClick={handleLogin}>
          {isPending ? <Loader2Icon className="animate-spin" /> : <GoogleIcon />}
          Entrar com Google
        </Button>

        {error && <p className="text-destructive text-center text-sm">{error}</p>}
      </CardContent>

      <CardFooter className="justify-center">
        <Button variant="link" size="sm" nativeButton={false} render={<Link href="/" />}>
          Voltar para a loja
        </Button>
      </CardFooter>
    </Card>
  );
};

export default LoginForm;
