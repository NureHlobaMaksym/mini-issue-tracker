import { FIELD_LIMITS } from "../../../shared/constants/field-limits.js";
import { z } from "zod";
export const loginSchema = z.strictObject({
  email: z
    .email()
    .max(FIELD_LIMITS.email)
    .transform((value) => value.toLowerCase()),
  password: z.string().min(1).max(FIELD_LIMITS.password.max),
});
