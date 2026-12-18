import { z } from "zod";
import {
  titleField,
  descriptionField,
  priorityField,
  userIdField,
} from "./issue-fields.js";
export const updateIssueSchema = z
  .strictObject({
    title: titleField.optional(),
    description: descriptionField.optional(),
    priority: priorityField.optional(),
    assignee_id: userIdField.nullable().optional(),
  })
  .refine(
    (value) => Object.keys(value).length > 0,
    "Передайте хоча б одне дозволене поле.",
  );
export type UpdateIssue = z.infer<typeof updateIssueSchema>;
