import type { Issue } from "./issue.interface";
export interface BoardMove {
  id: number;
  status: Issue["status"];
}
