import type { Issue } from "../interfaces/issue.interface.js";
export const STATUS_TRANSITIONS: Record<
  Issue["status"],
  readonly Issue["status"][]
> = {
  OPEN: ["OPEN", "IN_PROGRESS", "CLOSED"],
  IN_PROGRESS: ["IN_PROGRESS", "CLOSED"],
  CLOSED: ["CLOSED"],
};
