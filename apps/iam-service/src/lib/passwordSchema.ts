import { z } from "zod";

/**
 * Shared password validation schema
 * Requires: min 8 chars, max 72 chars (bcrypt safe), at least 1 letter + 1 number
 * Used across password reset, password change, and registration
 */
export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")
  .refine(
    (password) => {
      // At least one letter
      const hasLetter = /[a-zA-Z]/.test(password);
      // At least one number
      const hasNumber = /[0-9]/.test(password);
      return hasLetter && hasNumber;
    },
    {
      message: "Password must contain at least one letter and one number",
    }
  );

