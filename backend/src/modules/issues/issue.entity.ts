import { ISSUE_STATUS } from "./constants/issue-statuses.js";
import { ISSUE_PRIORITY } from "./constants/issue-priorities.js";
import { EntitySchema } from "typeorm";
export class IssueEntity {
  declare id: number;
  declare title: string;
  declare description: string;
  declare status: "OPEN" | "IN_PROGRESS" | "CLOSED";
  declare priority: "low" | "medium" | "high";
  declare assignee_id: number | null;
  declare created_at: string;
  declare workspace_id: number;
  declare project_id: number;
  declare deleted_at: string | null;
}
export const IssueEntitySchema = new EntitySchema<IssueEntity>({
  name: "IssueEntity",
  target: IssueEntity,
  tableName: "issues",
  columns: {
    id: { type: Number, primary: true, generated: true },
    title: { type: String },
    description: { type: String },
    status: { type: String, default: ISSUE_STATUS.OPEN },
    priority: { type: String, default: ISSUE_PRIORITY.MEDIUM },
    assignee_id: { type: Number, nullable: true },
    created_at: { type: String },
    workspace_id: { type: Number },
    project_id: { type: Number },
    deleted_at: { type: String, nullable: true },
  },
});
