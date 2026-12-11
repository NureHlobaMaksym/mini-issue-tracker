import type { z } from "zod";
import type { createCommentSchema } from "../schemas/create-comment.schema.js";
export type CreateComment = z.infer<typeof createCommentSchema>;
