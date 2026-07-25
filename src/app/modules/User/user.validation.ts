import { z } from "zod";

const updateProfile = z.object({
  fullName: z.string().min(1).optional(),
  email: z.string().email().optional(),
});

export const UserValidation = { updateProfile };
