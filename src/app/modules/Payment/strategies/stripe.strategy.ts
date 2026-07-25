import Stripe from "stripe";
import config from "../../../../config";
import {
  PaymentStrategy,
  InitiatePaymentResult,
  VerifyPaymentResult,
} from "./payment-strategy.interface";

const stripe = new Stripe(config.stripe.secret_key as string, {
  apiVersion: "2024-06-20",
});

export class StripeStrategy implements PaymentStrategy {
  async initiate(
    orderId: string,
    amount: number,
    paymentMethodId?: string,
    email?: string,
  ): Promise<InitiatePaymentResult> {
    const params: Stripe.PaymentIntentCreateParams = {
      amount: Math.round(amount * 100),
      currency: "usd",
      metadata: { orderId },
    };

    if (email) {
      params.receipt_email = email;
    }

    if (paymentMethodId) {
      params.payment_method = paymentMethodId;
      params.confirm = true;
      params.return_url =
        (process.env.FRONTEND_BASE_URL || "http://localhost:3000") +
        "/payment-result";
    }

    const paymentIntent = await stripe.paymentIntents.create(params);

    return {
      transactionId: paymentIntent.id,
      clientSecret: paymentIntent.client_secret ?? undefined,
      rawResponse: paymentIntent,
    };
  }

  async verify(transactionId: string): Promise<VerifyPaymentResult> {
    const paymentIntent = await stripe.paymentIntents.retrieve(transactionId);

    const statusMap: Record<string, "PENDING" | "SUCCESS" | "FAILED"> = {
      succeeded: "SUCCESS",
      processing: "PENDING",
      requires_payment_method: "FAILED",
      requires_action: "PENDING",
      canceled: "FAILED",
    };

    return {
      status: statusMap[paymentIntent.status] ?? "PENDING",
      transactionId: paymentIntent.id,
      rawResponse: paymentIntent,
    };
  }
}
