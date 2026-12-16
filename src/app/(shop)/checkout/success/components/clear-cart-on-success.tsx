'use client';

import { useEffect } from 'react';

import { clearCart } from '@/modules/cart';

/** Cleared only after the server confirms the Stripe session belongs to a paid order. */
const ClearCartOnSuccess = () => {
  useEffect(() => {
    clearCart();
  }, []);

  return null;
};

export default ClearCartOnSuccess;
