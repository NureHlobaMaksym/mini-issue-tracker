import type { ISSUE_STATUSES } from "../constants/issue-statuses.js";
import type { ISSUE_PRIORITIES } from "../constants/issue-priorities.js";
export interface Issue {
  id: number;
  display_number: number;
  title: string;
  description: string;
  status: (typeof ISSUE_STATUSES)[number];
  priority: (typeof ISSUE_PRIORITIES)[number];
  assignee_id: number | null;
  created_at: string;
}
