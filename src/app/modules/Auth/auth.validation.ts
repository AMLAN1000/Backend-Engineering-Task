import { z } from "zod";

const register = z.object({
  fullName: z.string({ required_error: "Full name is required" }).min(1),
  email: z.string({ required_error: "Email is required" }).email(),
  password: z.string({ required_error: "Password is required" }).min(6),
});

const login = z.object({
  email: z.string({ required_error: "Email is required" }).email(),
  password: z.string({ required_error: "Password is required" }),
});

const refreshToken = z.object({
  refreshToken: z.string({ required_error: "Refresh token is required" }),
});

export const AuthValidation = {
  register,
  login,
  refreshToken,
};
