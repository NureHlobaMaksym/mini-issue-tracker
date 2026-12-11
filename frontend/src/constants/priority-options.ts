export const ISSUE_PRIORITY = {
  LOW: "low",
  MEDIUM: "medium",
  HIGH: "high",
} as const;
export const PRIORITY_OPTIONS = [
  { value: ISSUE_PRIORITY.LOW, label: "Низький" },
  { value: ISSUE_PRIORITY.MEDIUM, label: "Середній" },
  { value: ISSUE_PRIORITY.HIGH, label: "Високий" },
];
