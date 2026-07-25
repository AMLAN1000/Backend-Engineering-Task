// Single point of provider selection — this is the ONLY place that knows both providers exist.
import { PaymentStrategy } from "./payment-strategy.interface";
import { StripeStrategy } from "./stripe.strategy";
import { BkashStrategy } from "./bkash.strategy";
import ApiError from "../../../../errors/ApiErrors";
import httpStatus from "http-status";

export const getPaymentStrategy = (provider: string): PaymentStrategy => {
  switch (provider.toLowerCase()) {
    case "stripe":
      return new StripeStrategy();
    case "bkash":
      return new BkashStrategy();
    default:
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        `Unsupported payment provider: ${provider}`,
        "UNSUPPORTED_PROVIDER",
      );
  }
};
