export type StripeCustomerRecord = {
  userId: string;
  stripeCustomerId: string;
};

export interface StripeCustomerRepository {
  findByUserId(userId: string): Promise<StripeCustomerRecord | null>;
  /**
   * Persists the mapping atomically. If another request won the race for the
   * same user, returns the winning record instead of throwing.
   */
  saveIfAbsent(input: { userId: string; stripeCustomerId: string }): Promise<StripeCustomerRecord>;
}
