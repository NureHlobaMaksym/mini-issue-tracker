import type { z } from "zod";
import type { createIssueSchema } from "../schemas/create-issue.schema.js";
export type CreateIssue = z.infer<typeof createIssueSchema>;
