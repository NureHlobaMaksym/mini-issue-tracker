import type { z } from "zod";
import type { issuePageQuerySchema } from "../schemas/issue-query.schema.js";
export type IssueQuery = z.infer<typeof issuePageQuerySchema>;
