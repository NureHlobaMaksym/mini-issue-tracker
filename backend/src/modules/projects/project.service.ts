import { IssueEntity } from "../issues/issue.entity.js";
import type { UpdateProject } from "./interfaces/update-project.type.js";
import type { ProjectQuery } from "./interfaces/project-query.interface.js";
import { ERROR_CODES } from "../../shared/constants/error-codes.js";
import { HttpStatus, Inject, Injectable } from "@nestjs/common";
import type { EntityManager } from "typeorm";
import { DatabaseService } from "../../database/database.service.js";
import { ProjectRepository } from "./project.repository.js";
import type { Identity } from "../auth/interfaces/identity.interface.js";
import type { ProjectDraft } from "./interfaces/project.type.js";
import { ApiError } from "../../shared/errors/api-error.js";
@Injectable()
export class ProjectService {
  constructor(
    @Inject(DatabaseService)
    private database: DatabaseService,
    @Inject(ProjectRepository)
    private repository: ProjectRepository,
  ) {}
  async require(manager: EntityManager, id: number, identity: Identity) {
    const project = await this.repository.find(manager, id);
    if (
      !project ||
      !(await this.repository.member(manager, identity.userId, id))
    )
      throw new ApiError(
        HttpStatus.NOT_FOUND,
        ERROR_CODES.PROJECT_NOT_FOUND,
        "Проєкт не знайдено.",
      );
    return project;
  }
  async requireOwner(manager: EntityManager, id: number, identity: Identity) {
    const project = await this.require(manager, id, identity);
    if (project.owner_id !== identity.userId)
      throw new ApiError(
        HttpStatus.FORBIDDEN,
        ERROR_CODES.ACCESS_DENIED,
        "Змінювати або видаляти проєкт може його власник.",
      );
    return project;
  }
  list(identity: Identity, query: ProjectQuery) {
    return this.database.run((manager) =>
      this.repository.list(manager, identity.userId, query),
    );
  }
  get(id: number, identity: Identity) {
    return this.database.run((manager) => this.require(manager, id, identity));
  }
  create(identity: Identity, data: ProjectDraft) {
    return this.database.run((manager) =>
      this.repository.create(manager, identity, data),
    );
  }
  update(id: number, identity: Identity, data: UpdateProject) {
    return this.database.run(async (manager) => {
      await this.requireOwner(manager, id, identity);
      return this.repository.update(manager, id, data);
    });
  }
  remove(id: number, identity: Identity) {
    return this.database.run(async (manager) => {
      await this.requireOwner(manager, id, identity);
      await this.repository.remove(manager, id);
      return { ok: true };
    });
  }
  users(id: number, identity: Identity) {
    return this.database.run(async (manager) => {
      await this.require(manager, id, identity);
      return this.repository.users(manager, id);
    });
  }
  members(id: number, identity: Identity, query: ProjectQuery) {
    return this.database.run(async (manager) => {
      await this.require(manager, id, identity);
      return this.repository.members(manager, id, query);
    });
  }
  removeMember(id: number, userId: number, identity: Identity) {
    return this.database.run(async (manager) => {
      const project = await this.requireOwner(manager, id, identity);
      if (project.owner_id === userId)
        throw new ApiError(
          HttpStatus.CONFLICT,
          ERROR_CODES.STATE_CONFLICT,
          "Власника проєкту не можна виключити.",
        );
      await this.repository.removeMember(manager, id, userId);
      await manager
        .getRepository(IssueEntity)
        .update({ project_id: id, assignee_id: userId }, { assignee_id: null });
      return { ok: true };
    });
  }
}
