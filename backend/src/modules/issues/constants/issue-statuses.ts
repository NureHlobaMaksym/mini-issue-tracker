export const ISSUE_STATUS = {
  OPEN: "OPEN",
  IN_PROGRESS: "IN_PROGRESS",
  CLOSED: "CLOSED",
} as const;
export const ISSUE_STATUSES = Object.values(ISSUE_STATUS);
