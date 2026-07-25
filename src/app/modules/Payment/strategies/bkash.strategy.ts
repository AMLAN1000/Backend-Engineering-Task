import axios from "axios";
import config from "../../../../config";
import {
  PaymentStrategy,
  InitiatePaymentResult,
  VerifyPaymentResult,
} from "./payment-strategy.interface";

export class BkashStrategy implements PaymentStrategy {
  async initiate(
    orderId: string,
    amount: number,
  ): Promise<InitiatePaymentResult> {
    const { data } = await axios.post(
      `${config.uddoktapay.base_url}/api/checkout-v2`,
      {
        full_name: "Customer",
        email: "customer@example.com", // ideally pass the real user's name/email in — see note below
        amount: amount.toFixed(2),
        metadata: { orderId },
        redirect_url: config.uddoktapay.redirect_url,
        return_type: "GET",
        cancel_url: config.uddoktapay.cancel_url,
        webhook_url: config.uddoktapay.webhook_url,
      },
      {
        headers: {
          "RT-UDDOKTAPAY-API-KEY": config.uddoktapay.api_key,
          "Content-Type": "application/json",
        },
      },
    );

    // UddoktaPay's invoice_id is our transactionId equivalent
    return {
      transactionId: data.invoice_id ?? data.metadata?.orderId ?? orderId,
      redirectUrl: data.payment_url,
      rawResponse: data,
    };
  }

  async verify(transactionId: string): Promise<VerifyPaymentResult> {
    const { data } = await axios.post(
      `${config.uddoktapay.base_url}/api/verify-payment`,
      { invoice_id: transactionId },
      {
        headers: {
          "RT-UDDOKTAPAY-API-KEY": config.uddoktapay.api_key,
          "Content-Type": "application/json",
        },
      },
    );

    const statusMap: Record<string, "PENDING" | "SUCCESS" | "FAILED"> = {
      COMPLETED: "SUCCESS",
      PENDING: "PENDING",
      ERROR: "FAILED",
    };

    return {
      status: statusMap[data.status] ?? "PENDING",
      transactionId: data.invoice_id ?? transactionId,
      rawResponse: data,
    };
  }
}
