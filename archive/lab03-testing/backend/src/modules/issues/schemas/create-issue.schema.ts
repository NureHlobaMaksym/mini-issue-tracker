import { z } from "zod";
import { titleField, descriptionField, priorityField } from "./issue-fields.js";
export const createIssueSchema = z.strictObject({
  title: titleField,
  description: descriptionField.default(""),
  priority: priorityField.default("medium"),
});
export type CreateIssue = z.infer<typeof createIssueSchema>;
