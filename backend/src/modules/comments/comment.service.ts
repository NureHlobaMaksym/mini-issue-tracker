import { ERROR_CODES } from "../../shared/constants/error-codes.js";
import { HttpStatus, Inject, Injectable } from "@nestjs/common";
import { DatabaseService } from "../../database/database.service.js";
import { ApiError, validationError } from "../../shared/errors/api-error.js";
import { IssueService } from "../issues/issue.service.js";
import { CommentRepository } from "./comment.repository.js";
import { ProjectMemberEntity } from "../projects/entities/project-member.entity.js";
import type { CreateComment } from "./interfaces/create-comment.type.js";
import type { Identity } from "../auth/interfaces/identity.interface.js";
import { APPLICATION_SETTINGS } from "../../shared/constants/injection-tokens.js";
import { ApplicationSettings } from "../../config/application-settings.js";
@Injectable()
export class CommentService {
  constructor(
    @Inject(DatabaseService)
    private database: DatabaseService,
    @Inject(IssueService)
    private issues: IssueService,
    @Inject(CommentRepository)
    private repository: CommentRepository,
    @Inject(APPLICATION_SETTINGS)
    private settings: ApplicationSettings,
  ) {}
  create(id: number, identity: Identity, data: CreateComment) {
    return this.database.run(async (manager) => {
      if (this.settings.authenticate && data.author_id !== identity.userId)
        throw new ApiError(
          HttpStatus.FORBIDDEN,
          ERROR_CODES.ACCESS_DENIED,
          "Коментар можна додати лише від свого імені.",
        );
      const issue = await this.issues.require(manager, id, identity);
      if (
        !(await manager.getRepository(ProjectMemberEntity).existsBy({
          user_id: data.author_id,
          project_id: issue.project_id,
        }))
      )
        throw validationError("Невідомий автор.", "body.author_id");
      return this.repository.create(manager, id, data);
    });
  }
  list(id: number, identity: Identity, limit?: number, offset?: number) {
    return this.database.run(async (manager) => {
      await this.issues.require(manager, id, identity);
      return this.repository.list(manager, id, limit, offset);
    });
  }
}
