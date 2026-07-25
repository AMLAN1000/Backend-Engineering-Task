import { z } from "zod";

const create = z.object({
  name: z.string({ required_error: "Category name is required" }).min(1),
  parentId: z.string().optional().nullable(),
});

const update = z.object({
  name: z.string().min(1).optional(),
  parentId: z.string().optional().nullable(),
});

export const CategoryValidation = { create, update };
