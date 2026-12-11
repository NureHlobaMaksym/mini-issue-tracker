import { Injectable } from "@nestjs/common";
import { LessThanOrEqual, MoreThan, type EntityManager } from "typeorm";
import { UserEntity } from "../users/user.entity.js";
import { SessionEntity } from "./entities/session.entity.js";
import { WorkspaceEntity } from "../projects/entities/workspace.entity.js";
import { WorkspaceMemberEntity } from "../projects/entities/workspace-member.entity.js";
import { ProjectMemberEntity } from "../projects/entities/project-member.entity.js";
import type { Identity } from "./interfaces/identity.interface.js";
@Injectable()
export class AuthRepository {
  account(manager: EntityManager, email: string) {
    return manager.getRepository(UserEntity).findOneBy({ email });
  }
  user(manager: EntityManager, id: number) {
    return manager.getRepository(UserEntity).findOne({
      where: { id },
      select: { id: true, name: true, email: true },
    });
  }
  createAccount(
    manager: EntityManager,
    name: string,
    email: string,
    passwordHash: string,
  ) {
    return manager
      .getRepository(UserEntity)
      .save({ name, email, password_hash: passwordHash });
  }
  createWorkspace(manager: EntityManager) {
    return manager
      .getRepository(WorkspaceEntity)
      .save({ name: "Особисті проєкти" });
  }
  async join(
    manager: EntityManager,
    userId: number,
    workspaceId: number,
    projectId?: number,
  ) {
    await manager
      .getRepository(WorkspaceMemberEntity)
      .upsert({ user_id: userId, workspace_id: workspaceId }, [
        "user_id",
        "workspace_id",
      ]);
    if (projectId)
      await manager
        .getRepository(ProjectMemberEntity)
        .upsert({ user_id: userId, project_id: projectId }, [
          "user_id",
          "project_id",
        ]);
  }
  async firstWorkspace(manager: EntityManager, userId: number) {
    return manager
      .getRepository(WorkspaceMemberEntity)
      .findOne({ where: { user_id: userId }, order: { workspace_id: "ASC" } });
  }
  async session(
    manager: EntityManager,
    hash: string,
  ): Promise<Identity | undefined> {
    const session = await manager.getRepository(SessionEntity).findOneBy({
      token_hash: hash,
      expires_at: MoreThan(new Date().toISOString()),
    });
    return session
      ? {
          userId: session.user_id,
          workspaceId: session.workspace_id,
          sessionHash: session.token_hash,
        }
      : undefined;
  }
  async createSession(
    manager: EntityManager,
    hash: string,
    userId: number,
    workspaceId: number,
    expires: string,
  ) {
    await manager
      .getRepository(SessionEntity)
      .delete({ expires_at: LessThanOrEqual(new Date().toISOString()) });
    await manager.getRepository(SessionEntity).insert({
      token_hash: hash,
      user_id: userId,
      workspace_id: workspaceId,
      expires_at: expires,
    });
  }
  async deleteSession(manager: EntityManager, hash: string) {
    await manager.getRepository(SessionEntity).delete({ token_hash: hash });
  }
  async updateWorkspace(
    manager: EntityManager,
    hash: string,
    workspaceId: number,
  ) {
    await manager
      .getRepository(SessionEntity)
      .update({ token_hash: hash }, { workspace_id: workspaceId });
  }
  async updateProfile(manager: EntityManager, userId: number, name: string) {
    await manager.getRepository(UserEntity).update({ id: userId }, { name });
    return this.user(manager, userId);
  }
}
