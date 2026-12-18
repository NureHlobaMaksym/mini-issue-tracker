import type { DatabaseSync } from "node:sqlite";
import type { Comment } from "./interfaces/comment.interface.js";
import type { CreateComment } from "./schemas/create-comment.schema.js";
import type { Page } from "../../shared/interfaces/page.interface.js";
export class CommentRepository {
  constructor(private db: DatabaseSync) {}
  create(issueId: number, data: CreateComment): Comment {
    const result = this.db
      .prepare(
        "INSERT INTO comments(issue_id, author_id, text, created_at) VALUES (?, ?, ?, ?)",
      )
      .run(issueId, data.author_id, data.text, new Date().toISOString());
    return this.db
      .prepare("SELECT * FROM comments WHERE id = ?")
      .get(Number(result.lastInsertRowid)) as unknown as Comment;
  }
  list(issueId: number, limit?: number, offset = 0): Page<Comment> {
    const total = Number(
      this.db
        .prepare("SELECT COUNT(*) AS total FROM comments WHERE issue_id = ?")
        .get(issueId)!.total,
    );
    const items = this.db
      .prepare(
        `SELECT * FROM comments WHERE issue_id = ? ORDER BY created_at ASC, id ASC${limit !== undefined ? " LIMIT ? OFFSET ?" : ""}`,
      )
      .all(
        issueId,
        ...(limit !== undefined ? [limit, offset] : []),
      ) as unknown as Comment[];
    return { items, total };
  }
}
