import { z } from "zod";
import { passwordSchema } from "../../lib/passwordSchema";

export const requestPasswordResetSchema = z.object({
  email: z.string().email("Invalid email format"),
});

export const confirmPasswordResetSchema = z.object({
  token: z.string().min(10, "Token is required and must be at least 10 characters"),
  newPassword: passwordSchema,
});

export type RequestPasswordResetInput = z.infer<typeof requestPasswordResetSchema>;
export type ConfirmPasswordResetInput = z.infer<typeof confirmPasswordResetSchema>;

