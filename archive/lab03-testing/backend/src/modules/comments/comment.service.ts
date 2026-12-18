import type { DatabaseSync } from "node:sqlite";
import { transaction } from "../../database/database.js";
import type { IssueService } from "../issues/issue.service.js";
import { CommentRepository } from "./comment.repository.js";
import type { CreateComment } from "./schemas/create-comment.schema.js";
export class CommentService {
  private repository: CommentRepository;
  constructor(
    private db: DatabaseSync,
    private issues: IssueService,
  ) {
    this.repository = new CommentRepository(db);
  }
  create(id: number, data: CreateComment) {
    return transaction(this.db, () => {
      this.issues.get(id);
      return this.repository.create(id, data);
    });
  }
  list(id: number, limit?: number, offset?: number) {
    return transaction(this.db, () => {
      this.issues.get(id);
      return this.repository.list(id, limit, offset);
    });
  }
}
