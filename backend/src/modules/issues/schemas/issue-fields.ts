import { FIELD_LIMITS } from "../../../shared/constants/field-limits.js";
import { z } from "zod";
import { ISSUE_PRIORITIES } from "../constants/issue-priorities.js";
export const titleField = z
  .string()
  .transform((s) => s.trim())
  .refine(
    (s) =>
      [...s].length >= FIELD_LIMITS.issueTitle.min &&
      [...s].length <= FIELD_LIMITS.issueTitle.max,
    `Назва має містити ${FIELD_LIMITS.issueTitle.min}–${FIELD_LIMITS.issueTitle.max} символів після обрізання.`,
  );
export const descriptionField = z
  .string()
  .refine(
    (s) => [...s].length <= FIELD_LIMITS.description,
    `Опис: максимум ${FIELD_LIMITS.description} символів.`,
  );
export const priorityField = z.enum(ISSUE_PRIORITIES);
export const userIdField = z.number().int().positive();
