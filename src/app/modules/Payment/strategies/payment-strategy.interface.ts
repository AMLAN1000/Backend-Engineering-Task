// Strategy pattern contract — every payment provider implements this shape.
// PaymentService depends only on this interface, never on Stripe/bKash directly.

export interface InitiatePaymentResult {
  transactionId: string;
  redirectUrl?: string; // for bKash-style redirect flows
  clientSecret?: string; // for Stripe-style client-confirmed flows
  rawResponse: any;
}

export interface VerifyPaymentResult {
  status: "PENDING" | "SUCCESS" | "FAILED";
  transactionId: string;
  rawResponse: any;
}

export interface PaymentStrategy {
  initiate(
    orderId: string,
    amount: number,
    paymentMethodId?: string,
    email?: string,
  ): Promise<InitiatePaymentResult>;
  verify(transactionId: string): Promise<VerifyPaymentResult>;
}
