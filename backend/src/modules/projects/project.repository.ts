import type { UpdateProject } from "./interfaces/update-project.type.js";
import type { ProjectQuery } from "./interfaces/project-query.interface.js";
import { Injectable } from "@nestjs/common";
import { IsNull, type EntityManager } from "typeorm";
import { ProjectEntity } from "./entities/project.entity.js";
import { ProjectMemberEntity } from "./entities/project-member.entity.js";
import { UserEntity } from "../users/user.entity.js";
import type { Identity } from "../auth/interfaces/identity.interface.js";
import type { ProjectDraft } from "./interfaces/project.type.js";
@Injectable()
export class ProjectRepository {
  find(manager: EntityManager, id: number) {
    return manager
      .getRepository(ProjectEntity)
      .findOneBy({ id, deleted_at: IsNull() });
  }
  async member(manager: EntityManager, userId: number, projectId: number) {
    return manager
      .getRepository(ProjectMemberEntity)
      .existsBy({ user_id: userId, project_id: projectId });
  }
  async list(manager: EntityManager, userId: number, query: ProjectQuery) {
    const builder = manager
      .getRepository(ProjectEntity)
      .createQueryBuilder("project")
      .innerJoin(
        ProjectMemberEntity,
        "membership",
        "membership.project_id=project.id AND membership.user_id=:userId",
        { userId },
      )
      .where("project.deleted_at IS NULL");
    if (query.search?.trim())
      builder.andWhere(
        "(instr(unicode_lower(project.name),unicode_lower(:search))>0 OR instr(unicode_lower(project.description),unicode_lower(:search))>0)",
        { search: query.search.trim() },
      );
    const [items, total] = await builder
      .orderBy("project.created_at", "ASC")
      .addOrderBy("project.id", "ASC")
      .skip(query.offset)
      .take(query.limit)
      .getManyAndCount();
    return { items, total };
  }
  async create(manager: EntityManager, identity: Identity, data: ProjectDraft) {
    const now = new Date().toISOString();
    const project = await manager.getRepository(ProjectEntity).save({
      ...data,
      workspace_id: identity.workspaceId,
      owner_id: identity.userId,
      created_at: now,
      updated_at: now,
      deleted_at: null,
    });
    await manager
      .getRepository(ProjectMemberEntity)
      .insert({ user_id: identity.userId, project_id: project.id });
    return project;
  }
  async update(manager: EntityManager, id: number, data: UpdateProject) {
    await manager
      .getRepository(ProjectEntity)
      .update({ id }, { ...data, updated_at: new Date().toISOString() });
    return this.find(manager, id);
  }
  async remove(manager: EntityManager, id: number) {
    await manager
      .getRepository(ProjectEntity)
      .update({ id }, { deleted_at: new Date().toISOString() });
  }
  users(manager: EntityManager, projectId: number) {
    return manager
      .getRepository(UserEntity)
      .createQueryBuilder("user")
      .innerJoin(
        ProjectMemberEntity,
        "membership",
        "membership.user_id=user.id AND membership.project_id=:projectId",
        { projectId },
      )
      .select(["user.id", "user.name"])
      .orderBy("user.id", "ASC")
      .getMany();
  }
  async members(
    manager: EntityManager,
    projectId: number,
    query: ProjectQuery,
  ) {
    const builder = manager
      .getRepository(UserEntity)
      .createQueryBuilder("user")
      .innerJoin(
        ProjectMemberEntity,
        "membership",
        "membership.user_id=user.id AND membership.project_id=:projectId",
        { projectId },
      )
      .select(["user.id", "user.name"]);
    if (query.search?.trim())
      builder.where(
        "instr(unicode_lower(user.name),unicode_lower(:search))>0",
        { search: query.search.trim() },
      );
    const [items, total] = await builder
      .orderBy("user.id", "ASC")
      .skip(query.offset)
      .take(query.limit)
      .getManyAndCount();
    return { items, total };
  }
  async removeMember(
    manager: EntityManager,
    projectId: number,
    userId: number,
  ) {
    await manager
      .getRepository(ProjectMemberEntity)
      .delete({ project_id: projectId, user_id: userId });
  }
}
