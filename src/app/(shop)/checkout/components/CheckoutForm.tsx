'use client';

import { useState } from 'react';

import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';

import { createCheckoutSession } from '@/actions/checkout';
import { Button } from '@/components/ui/button';
import { toast } from '@/components/ui/toast';
import { getStripe } from '@/lib/stripe-client';

interface CheckoutFormProps {
  items: Array<{ productId: string; quantity: number }>;
  successUrl: string;
  cancelUrl: string;
}

const CheckoutForm = ({ items, successUrl, cancelUrl }: CheckoutFormProps) => {
  const stripe = useStripe();
  const elements = useElements();
  const [loading, setLoading] = useState(false);
  const [stripePromise] = useState(() => getStripe());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setLoading(true);
    try {
      const { url } = await createCheckoutSession({ items, successUrl, cancelUrl });
      if (url) {
        window.location.href = url;
      }
    } catch (err) {
      toast.add({
        title: 'Erro ao criar checkout',
        description: 'Tente novamente em instantes.',
        type: 'error',
        timeout: 4000,
      });
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <Elements stripe={stripePromise}>
        <PaymentElement
          options={{
            layout: 'tabs',
            paymentMethodOrder: ['card', 'pix'],
          }}
        />
      </Elements>
      <Button type="submit" disabled={loading} className="mt-4 w-full">
        {loading ? 'Redirecionando...' : 'Pagar com Cartão ou Pix'}
      </Button>
    </form>
  );
};

export default CheckoutForm;
