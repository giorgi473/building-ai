import { z } from "zod";

export function loadEnv<T extends z.ZodSchema>(schema: T): z.infer<T> {
  const result = schema.safeParse(process.env);

  if (!result.success) {
    const errors = result.error.errors.map((err) => {
      return `${err.path.join(".")}: ${err.message}`;
    });

    throw new Error(
      `Environment validation failed:\n${errors.join("\n")}\n\nPlease check your .env file.`
    );
  }

  return result.data;
}

