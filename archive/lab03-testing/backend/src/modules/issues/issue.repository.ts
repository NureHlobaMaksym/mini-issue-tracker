import type { DatabaseSync, SQLInputValue } from "node:sqlite";
import type { Issue } from "./interfaces/issue.interface.js";
import type { CreateIssue } from "./schemas/create-issue.schema.js";
import type { UpdateIssue } from "./schemas/update-issue.schema.js";
import type { IssueQuery } from "./schemas/issue-query.schema.js";
import type { Page } from "../../shared/interfaces/page.interface.js";

export class IssueRepository {
  constructor(private db: DatabaseSync) {}
  find(id: number) {
    return this.db
      .prepare("SELECT * FROM issues WHERE id = ?")
      .get(id) as unknown as Issue | undefined;
  }
  create(data: CreateIssue): Issue {
    const result = this.db
      .prepare(
        "INSERT INTO issues (title, description, priority, created_at) VALUES (?, ?, ?, ?)",
      )
      .run(
        data.title,
        data.description,
        data.priority,
        new Date().toISOString(),
      );
    return this.find(Number(result.lastInsertRowid))!;
  }
  update(id: number, data: UpdateIssue): Issue {
    // Keys are whitelisted rather than interpolated from the request.
    const keys = (
      ["title", "description", "priority", "assignee_id"] as const
    ).filter((key) => data[key] !== undefined);
    this.db
      .prepare(
        `UPDATE issues SET ${keys.map((key) => `${key} = ?`).join(", ")} WHERE id = ?`,
      )
      .run(...keys.map((key) => data[key] as SQLInputValue), id);
    return this.find(id)!;
  }
  setStatus(id: number, status: Issue["status"]): Issue {
    this.db
      .prepare("UPDATE issues SET status = ? WHERE id = ?")
      .run(status, id);
    return this.find(id)!;
  }
  list(query: Partial<IssueQuery>): Page<Issue> {
    const conditions: string[] = [];
    const values: SQLInputValue[] = [];
    if (query.status) {
      conditions.push("status = ?");
      values.push(query.status);
    }
    if (query.priority) {
      conditions.push("priority = ?");
      values.push(query.priority);
    }
    if (query.search?.trim()) {
      conditions.push(
        "(instr(unicode_lower(title), unicode_lower(?)) > 0 OR instr(unicode_lower(description), unicode_lower(?)) > 0 OR CAST(id AS TEXT) = ?)",
      );
      values.push(
        query.search.trim(),
        query.search.trim(),
        query.search.trim().replace(/^#/, ""),
      );
    }
    const where = conditions.length ? ` WHERE ${conditions.join(" AND ")}` : "";
    const total = Number(
      this.db
        .prepare(`SELECT COUNT(*) AS total FROM issues${where}`)
        .get(...values)!.total,
    );
    const pagination = query.limit !== undefined ? " LIMIT ? OFFSET ?" : "";
    const items = this.db
      .prepare(
        `SELECT * FROM issues${where} ORDER BY created_at ASC, id ASC${pagination}`,
      )
      .all(
        ...values,
        ...(query.limit !== undefined ? [query.limit, query.offset ?? 0] : []),
      ) as unknown as Issue[];
    return { items, total };
  }
  statistics() {
    return this.db
      .prepare(
        `SELECT COUNT(*) AS total, COALESCE(SUM(status='OPEN'),0) AS open, COALESCE(SUM(status='IN_PROGRESS'),0) AS in_progress, COALESCE(SUM(status='CLOSED'),0) AS closed FROM issues`,
      )
      .get();
  }
}
