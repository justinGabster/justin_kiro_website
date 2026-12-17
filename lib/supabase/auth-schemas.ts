import { z } from "zod";

const emailSchema = z
  .email({ error: "Enter a valid email address." })
  .max(254, { error: "Email address is too long." })
  .trim()
  .toLowerCase();

export const loginSchema = z.object({
  email: emailSchema,
  password: z
    .string({ error: "Password is required." })
    .min(1, { error: "Password is required." })
    .max(1024, { error: "Password is too long." }),
});

export const registerSchema = z.object({
  name: z
    .string({ error: "Name must be text." })
    .trim()
    .max(100, { error: "Name must be 100 characters or fewer." })
    .optional()
    .transform((value) => value || undefined),
  email: emailSchema,
  password: z
    .string({ error: "Password is required." })
    .min(8, { error: "Password must be at least 8 characters." })
    .max(128, { error: "Password must be 128 characters or fewer." })
    .regex(/[A-Za-z]/, { error: "Password must include a letter." })
    .regex(/[0-9]/, { error: "Password must include a number." })
    .regex(/[^A-Za-z0-9]/, {
      error: "Password must include a special character.",
    }),
});

export const adminSeedSchema = z.object({
  email: emailSchema,
  password: z
    .string()
    .min(12, "ADMIN_INITIAL_PASSWORD must contain at least 12 characters.")
    .max(128, "ADMIN_INITIAL_PASSWORD must contain at most 128 characters.")
    .regex(/[a-z]/, "ADMIN_INITIAL_PASSWORD must include a lowercase letter.")
    .regex(/[A-Z]/, "ADMIN_INITIAL_PASSWORD must include an uppercase letter.")
    .regex(/[0-9]/, "ADMIN_INITIAL_PASSWORD must include a number.")
    .regex(
      /[^A-Za-z0-9]/,
      "ADMIN_INITIAL_PASSWORD must include a special character.",
    ),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
