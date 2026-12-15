import type { Money } from '@/shared/domain/money';

export type CreateCustomerInput = {
  email: string;
  userId: string;
};

export type CreatedCustomer = {
  id: string;
};

export type CheckoutSessionLineItem = {
  productName: string;
  quantity: number;
  unitPrice: Money;
  discountPercentage: number;
  stripePriceId: string | null;
};

export type CreateCheckoutSessionGatewayInput = {
  orderId: string;
  userId: string;
  customerId: string;
  lineItems: readonly CheckoutSessionLineItem[];
  successUrl: string;
  cancelUrl: string;
};

export type CreatedCheckoutSession = {
  id: string;
  url: string | null;
};

export interface CheckoutSessionGateway {
  createCustomer(input: CreateCustomerInput): Promise<CreatedCustomer>;
  createSession(input: CreateCheckoutSessionGatewayInput): Promise<CreatedCheckoutSession>;
}
