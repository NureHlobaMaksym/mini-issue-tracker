import { ISSUE_STATUS } from "./constants/issue-statuses.js";
import { Injectable } from "@nestjs/common";
import { IsNull, type EntityManager } from "typeorm";
import { IssueEntity } from "./issue.entity.js";
import type { IssueQuery } from "./interfaces/issue-query.type.js";
import type { CreateIssue } from "./interfaces/create-issue.type.js";
import type { UpdateIssue } from "./interfaces/update-issue.type.js";
import type { Issue } from "./interfaces/issue.interface.js";
@Injectable()
export class IssueRepository {
  private ordinal(alias = "issue") {
    return `(SELECT COUNT(*) FROM issues previous WHERE previous.project_id=${alias}.project_id AND previous.deleted_at IS NULL AND (previous.created_at < ${alias}.created_at OR (previous.created_at=${alias}.created_at AND previous.id<=${alias}.id)))`;
  }
  serialize(entity: IssueEntity, displayNumber: number): Issue {
    const {
      id,
      title,
      description,
      status,
      priority,
      assignee_id,
      created_at,
    } = entity;
    return {
      id,
      display_number: displayNumber,
      title,
      description,
      status,
      priority,
      assignee_id,
      created_at,
    };
  }
  find(manager: EntityManager, id: number) {
    return manager
      .getRepository(IssueEntity)
      .findOneBy({ id, deleted_at: IsNull() });
  }
  async view(manager: EntityManager, entity: IssueEntity) {
    const raw = await manager
      .getRepository(IssueEntity)
      .createQueryBuilder("issue")
      .select(this.ordinal(), "display_number")
      .where("issue.id=:id", { id: entity.id })
      .getRawOne<{
        display_number: number;
      }>();
    return this.serialize(entity, Number(raw!.display_number));
  }
  async create(
    manager: EntityManager,
    projectId: number,
    workspaceId: number,
    data: CreateIssue,
  ) {
    const entity = await manager.getRepository(IssueEntity).save({
      ...data,
      project_id: projectId,
      workspace_id: workspaceId,
      status: ISSUE_STATUS.OPEN,
      deleted_at: null,
      created_at: new Date().toISOString(),
    });
    return this.view(manager, entity);
  }
  async update(manager: EntityManager, id: number, data: UpdateIssue) {
    await manager.getRepository(IssueEntity).update({ id }, data);
    return this.view(manager, (await this.find(manager, id))!);
  }
  async setStatus(manager: EntityManager, id: number, status: Issue["status"]) {
    await manager.getRepository(IssueEntity).update({ id }, { status });
    return this.view(manager, (await this.find(manager, id))!);
  }
  async remove(manager: EntityManager, id: number) {
    await manager
      .getRepository(IssueEntity)
      .update({ id }, { deleted_at: new Date().toISOString() });
    return { ok: true };
  }
  async list(
    manager: EntityManager,
    projectId: number,
    query: Partial<IssueQuery>,
  ) {
    const builder = manager
      .getRepository(IssueEntity)
      .createQueryBuilder("issue")
      .addSelect(this.ordinal(), "display_number")
      .where("issue.project_id=:projectId AND issue.deleted_at IS NULL", {
        projectId,
      });
    if (query.status)
      builder.andWhere("issue.status=:status", { status: query.status });
    if (query.priority)
      builder.andWhere("issue.priority=:priority", {
        priority: query.priority,
      });
    if (query.search?.trim())
      builder.andWhere(
        `(instr(unicode_lower(issue.title),unicode_lower(:search))>0 OR instr(unicode_lower(issue.description),unicode_lower(:search))>0 OR ${this.ordinal()}=:ordinal)`,
        {
          search: query.search.trim(),
          ordinal: Number(query.search.trim().replace(/^#/, "")) || 0,
        },
      );
    const total = await builder.getCount();
    builder.orderBy("issue.created_at", "ASC").addOrderBy("issue.id", "ASC");
    if (query.limit !== undefined)
      builder.skip(query.offset ?? 0).take(query.limit);
    const { entities, raw } = await builder.getRawAndEntities();
    return {
      items: entities.map((entity, index) =>
        this.serialize(entity, Number(raw[index].display_number)),
      ),
      total,
    };
  }
  async statistics(manager: EntityManager, projectId: number) {
    const items = await manager
      .getRepository(IssueEntity)
      .findBy({ project_id: projectId, deleted_at: IsNull() });
    return {
      total: items.length,
      open: items.filter((issue) => issue.status === ISSUE_STATUS.OPEN).length,
      in_progress: items.filter(
        (issue) => issue.status === ISSUE_STATUS.IN_PROGRESS,
      ).length,
      closed: items.filter((issue) => issue.status === ISSUE_STATUS.CLOSED)
        .length,
    };
  }
}
