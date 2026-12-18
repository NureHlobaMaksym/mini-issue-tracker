import type { DatabaseSync } from "node:sqlite";
import { transaction } from "../../database/database.js";
import { ApiError } from "../../shared/errors/api-error.js";
import { IssueRepository } from "./issue.repository.js";
import type { Issue } from "./interfaces/issue.interface.js";
import type { CreateIssue } from "./schemas/create-issue.schema.js";
import type { UpdateIssue } from "./schemas/update-issue.schema.js";
import type { IssueQuery } from "./schemas/issue-query.schema.js";
import { STATUS_TRANSITIONS } from "./constants/status-transitions.js";
export class IssueService {
  private repository: IssueRepository;
  constructor(private db: DatabaseSync) {
    this.repository = new IssueRepository(db);
  }
  get(id: number): Issue {
    const issue = this.repository.find(id);
    if (!issue)
      throw new ApiError(404, "issue_not_found", "Заявку не знайдено.");
    return issue;
  }
  create(data: CreateIssue) {
    return transaction(this.db, () => this.repository.create(data));
  }
  list(query: Partial<IssueQuery>) {
    return transaction(this.db, () => this.repository.list(query));
  }
  statistics() {
    return this.repository.statistics();
  }
  update(id: number, data: UpdateIssue) {
    return transaction(this.db, () => {
      if (this.get(id).status === "CLOSED")
        throw new ApiError(
          409,
          "state_conflict",
          "Закриту заявку не можна редагувати.",
        );
      return this.repository.update(id, data);
    });
  }
  setStatus(id: number, status: Issue["status"]) {
    return transaction(this.db, () => {
      const issue = this.get(id);
      if (!STATUS_TRANSITIONS[issue.status].includes(status))
        throw new ApiError(
          409,
          "state_conflict",
          `Перехід із ${issue.status} до ${status} заборонений.`,
        );
      return status === issue.status
        ? issue
        : this.repository.setStatus(id, status);
    });
  }
}
