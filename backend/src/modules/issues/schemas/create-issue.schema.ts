import { ISSUE_PRIORITY } from "../constants/issue-priorities.js";
import { z } from "zod";
import {
  titleField,
  descriptionField,
  priorityField,
  userIdField,
} from "./issue-fields.js";
export const createIssueSchema = z.strictObject({
  title: titleField,
  assignee_id: userIdField.nullable().default(null),
  description: descriptionField.default(""),
  priority: priorityField.default(ISSUE_PRIORITY.MEDIUM),
});
