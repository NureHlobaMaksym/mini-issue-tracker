import { FIELD_LIMITS } from "../../../shared/constants/field-limits.js";
import { z } from "zod";
import { userIdField } from "../../issues/schemas/issue-fields.js";
export const createCommentSchema = z.strictObject({
  author_id: userIdField,
  text: z
    .string()
    .refine(
      (s) => s.trim().length > 0,
      "Коментар має містити хоча б один непробільний символ.",
    )
    .refine(
      (s) => [...s].length <= FIELD_LIMITS.comment,
      `Коментар: максимум ${FIELD_LIMITS.comment} символів.`,
    ),
});
