export interface Issue {
  id: number;
  display_number: number;
  title: string;
  description: string;
  priority: "low" | "medium" | "high";
  status: "OPEN" | "IN_PROGRESS" | "CLOSED";
  assignee_id: number | null;
  created_at: string;
}
