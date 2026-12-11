import type { Issue } from "./issue.interface";
export interface BoardColumn {
  status: Issue["status"];
  label: string;
  search: string;
  items: Issue[];
  total: number;
  loading: boolean;
  error: string;
}
