import { ERROR_CODES } from "../../shared/constants/error-codes.js";
import { HttpStatus, Inject, Injectable } from "@nestjs/common";
import type { EntityManager } from "typeorm";
import { DatabaseService } from "../../database/database.service.js";
import { IssueRepository } from "./issue.repository.js";
import { ProjectService } from "../projects/project.service.js";
import { ProjectMemberEntity } from "../projects/entities/project-member.entity.js";
import type { Identity } from "../auth/interfaces/identity.interface.js";
import { ApiError, validationError } from "../../shared/errors/api-error.js";
import { STATUS_TRANSITIONS } from "./constants/status-transitions.js";
import type { Issue } from "./interfaces/issue.interface.js";
import type { CreateIssue } from "./interfaces/create-issue.type.js";
import type { UpdateIssue } from "./interfaces/update-issue.type.js";
import type { IssueQuery } from "./interfaces/issue-query.type.js";
@Injectable()
export class IssueService {
  constructor(
    @Inject(DatabaseService)
    private database: DatabaseService,
    @Inject(IssueRepository)
    private repository: IssueRepository,
    @Inject(ProjectService)
    private projects: ProjectService,
  ) {}
  async require(manager: EntityManager, id: number, identity: Identity) {
    const issue = await this.repository.find(manager, id);
    if (!issue)
      throw new ApiError(
        HttpStatus.NOT_FOUND,
        ERROR_CODES.ISSUE_NOT_FOUND,
        "Заявку не знайдено.",
      );
    try {
      await this.projects.require(manager, issue.project_id, identity);
    } catch (error) {
      if (
        !(error instanceof ApiError) ||
        error.code !== ERROR_CODES.PROJECT_NOT_FOUND
      )
        throw error;
      throw new ApiError(
        HttpStatus.NOT_FOUND,
        ERROR_CODES.ISSUE_NOT_FOUND,
        "Заявку не знайдено.",
      );
    }
    return issue;
  }
  get(id: number, identity: Identity) {
    return this.database.run(async (manager) =>
      this.repository.view(manager, await this.require(manager, id, identity)),
    );
  }
  create(projectId: number, identity: Identity, data: CreateIssue) {
    return this.database.run(async (manager) => {
      const project = await this.projects.require(manager, projectId, identity);
      if (
        data.assignee_id !== null &&
        !(await manager
          .getRepository(ProjectMemberEntity)
          .existsBy({ project_id: projectId, user_id: data.assignee_id }))
      )
        throw validationError(
          "Виконавець не є учасником цього проєкту.",
          "body.assignee_id",
        );
      return this.repository.create(
        manager,
        projectId,
        project.workspace_id,
        data,
      );
    });
  }
  list(projectId: number, identity: Identity, query: Partial<IssueQuery>) {
    return this.database.run(async (manager) => {
      await this.projects.require(manager, projectId, identity);
      return this.repository.list(manager, projectId, query);
    });
  }
  statistics(projectId: number, identity: Identity) {
    return this.database.run(async (manager) => {
      await this.projects.require(manager, projectId, identity);
      return this.repository.statistics(manager, projectId);
    });
  }
  update(id: number, identity: Identity, data: UpdateIssue) {
    return this.database.run(async (manager) => {
      const issue = await this.require(manager, id, identity);
      if (
        data.assignee_id !== undefined &&
        data.assignee_id !== null &&
        !(await manager.getRepository(ProjectMemberEntity).existsBy({
          project_id: issue.project_id,
          user_id: data.assignee_id,
        }))
      )
        throw validationError(
          "Виконавець не є учасником цього проєкту.",
          "body.assignee_id",
        );
      return this.repository.update(manager, id, data);
    });
  }
  setStatus(id: number, identity: Identity, status: Issue["status"]) {
    return this.database.run(async (manager) => {
      const issue = await this.require(manager, id, identity);
      if (!STATUS_TRANSITIONS[issue.status].includes(status))
        throw new ApiError(
          HttpStatus.CONFLICT,
          ERROR_CODES.STATE_CONFLICT,
          `Перехід із ${issue.status} до ${status} заборонений.`,
        );
      return issue.status === status
        ? this.repository.view(manager, issue)
        : this.repository.setStatus(manager, id, status);
    });
  }
  remove(id: number, identity: Identity) {
    return this.database.run(async (manager) => {
      await this.require(manager, id, identity);
      return this.repository.remove(manager, id);
    });
  }
}
