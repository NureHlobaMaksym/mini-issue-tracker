import { ISSUE_STATUS, ISSUE_STATUSES } from "./issue-statuses.js";
type IssueStatus = (typeof ISSUE_STATUSES)[number];
export const STATUS_TRANSITIONS: Readonly<
  Record<IssueStatus, readonly IssueStatus[]>
> = {
  [ISSUE_STATUS.OPEN]: ISSUE_STATUSES,
  [ISSUE_STATUS.IN_PROGRESS]: ISSUE_STATUSES,
  [ISSUE_STATUS.CLOSED]: [ISSUE_STATUS.CLOSED],
} as const;
