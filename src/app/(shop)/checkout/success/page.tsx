'use client';

import { useEffect } from 'react';

import { clearCart } from '@/lib/cart';

const CheckoutSuccessPage = () => {
  useEffect(() => {
    clearCart();
  }, []);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="text-center">
        <h1 className="text-2xl font-bold">Pagamento aprovado! ✅</h1>
        <p className="text-muted-foreground mt-2">Obrigado pela sua compra.</p>
      </div>
    </div>
  );
};

export default CheckoutSuccessPage;
