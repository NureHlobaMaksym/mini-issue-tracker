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
    .refine((s) => [...s].length <= 1000, "Коментар: максимум 1000 символів."),
});
export type CreateComment = z.infer<typeof createCommentSchema>;
