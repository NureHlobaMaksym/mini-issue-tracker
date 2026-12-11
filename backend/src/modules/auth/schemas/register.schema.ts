import { z } from "zod";
import { FIELD_LIMITS } from "../../../shared/constants/field-limits.js";
import { TOKEN_PATTERN } from "../constants/crypto-settings.js";
export const registerSchema = z.strictObject({
  name: z.string().trim().min(FIELD_LIMITS.name.min).max(FIELD_LIMITS.name.max),
  email: z
    .email()
    .max(FIELD_LIMITS.email)
    .transform((value) => value.toLowerCase()),
  password: z
    .string()
    .min(FIELD_LIMITS.password.min)
    .max(FIELD_LIMITS.password.max),
  invite_token: z.string().regex(TOKEN_PATTERN).optional(),
});
