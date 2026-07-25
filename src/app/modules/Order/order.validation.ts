import { z } from "zod";

const orderItem = z.object({
  productId: z.string({ required_error: "productId is required" }),
  quantity: z
    .number({ required_error: "quantity is required" })
    .int()
    .positive(),
});

const create = z.object({
  items: z.array(orderItem).min(1, "Order must contain at least one item"),
});

export const OrderValidation = { create };
