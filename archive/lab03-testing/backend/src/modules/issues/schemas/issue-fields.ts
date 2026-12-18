import { z } from "zod";
import { ISSUE_PRIORITIES } from "../constants/issue-priorities.js";
export const titleField = z
  .string()
  .transform((s) => s.trim())
  .refine(
    (s) => [...s].length >= 3 && [...s].length <= 120,
    "Назва має містити 3–120 символів після обрізання.",
  );
export const descriptionField = z
  .string()
  .refine((s) => [...s].length <= 2000, "Опис: максимум 2000 символів.");
export const priorityField = z.enum(ISSUE_PRIORITIES);
export const userIdField = z
  .number()
  .int()
  .refine((id) => id === 1 || id === 2, "Невідомий користувач.");
