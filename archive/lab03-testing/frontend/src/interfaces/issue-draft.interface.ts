import type { Issue } from "./issue.interface";
export interface IssueDraft {
  title: string;
  description: string;
  priority: Issue["priority"];
  assignee_id: number | null;
}
