import type { z } from "zod";
import type { updateIssueSchema } from "../schemas/update-issue.schema.js";
export type UpdateIssue = z.infer<typeof updateIssueSchema>;
