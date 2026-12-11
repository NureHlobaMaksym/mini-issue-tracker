import { z } from "zod";
import { FIELD_LIMITS } from "../../../shared/constants/field-limits.js";
export const projectSchema = z.strictObject({
  name: z
    .string()
    .trim()
    .min(FIELD_LIMITS.projectName.min)
    .max(FIELD_LIMITS.projectName.max),
  description: z.string().max(FIELD_LIMITS.projectDescription).default(""),
});
