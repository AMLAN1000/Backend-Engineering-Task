import { z } from "zod";

const create = z.object({
  name: z.string({ required_error: "Name is required" }).min(1),
  sku: z.string({ required_error: "SKU is required" }).min(1),
  description: z.string().optional(),
  price: z.number({ required_error: "Price is required" }).positive(),
  stock: z.number().int().nonnegative().default(0),
  categoryId: z.string().optional().nullable(),
  status: z.enum(["ACTIVE", "INACTIVE"]).optional(),
});

const update = create.partial();

export const ProductValidation = { create, update };
