import { Suspense } from 'react';

import type { Metadata } from 'next';

import CheckoutSuccessContent from './components/checkout-success-content';

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Confirmação do pedido | FSW Store',
  };
}

export default function CheckoutSuccessPage({ searchParams }: PageProps<'/checkout/success'>) {
  return (
    <Suspense
      fallback={
        <div className="text-muted-foreground mx-auto flex w-full max-w-3xl justify-center px-4 py-24 text-sm">
          Confirmando pagamento...
        </div>
      }
    >
      <CheckoutSuccessContent searchParams={searchParams} />
    </Suspense>
  );
}
