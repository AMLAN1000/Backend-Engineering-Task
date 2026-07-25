import { z } from "zod";

const initiate = z.object({
  orderId: z.string({ required_error: "orderId is required" }),
  provider: z.enum(["stripe", "bkash"], {
    required_error: "provider is required",
  }),
  paymentMethodId: z.string().optional(),
});

const verify = z.object({
  transactionId: z.string({ required_error: "transactionId is required" }),
});

export const PaymentValidation = { initiate, verify };
