export const ISSUE_STATUS = {
  OPEN: "OPEN",
  IN_PROGRESS: "IN_PROGRESS",
  CLOSED: "CLOSED",
} as const;
export const STATUS_OPTIONS = [
  { value: ISSUE_STATUS.OPEN, label: "Відкрито" },
  { value: ISSUE_STATUS.IN_PROGRESS, label: "У роботі" },
  { value: ISSUE_STATUS.CLOSED, label: "Закрито" },
];
