import { Injectable } from "@nestjs/common";
import { IsNull, MoreThan, Not } from "typeorm";
import type { EntityManager } from "typeorm";
import { InvitationEntity } from "./invitation.entity.js";
@Injectable()
export class InvitationRepository {
  create(
    manager: EntityManager,
    hash: string,
    workspaceId: number,
    projectId: number,
    userId: number,
    expires: string,
    ciphertext: string,
  ) {
    return manager.getRepository(InvitationEntity).insert({
      token_hash: hash,
      token_ciphertext: ciphertext,
      workspace_id: workspaceId,
      project_id: projectId,
      created_by: userId,
      expires_at: expires,
      used_by: null,
    });
  }
  find(manager: EntityManager, hash: string) {
    return manager
      .getRepository(InvitationEntity)
      .findOneBy({ token_hash: hash });
  }
  consume(manager: EntityManager, hash: string, userId: number) {
    return manager
      .getRepository(InvitationEntity)
      .update({ token_hash: hash }, { used_by: userId });
  }
  active(manager: EntityManager, projectId: number) {
    return manager.getRepository(InvitationEntity).findOne({
      where: {
        project_id: projectId,
        used_by: IsNull(),
        expires_at: MoreThan(new Date().toISOString()),
        token_ciphertext: Not(IsNull()),
      },
      order: { expires_at: "DESC" },
    });
  }
  latest(manager: EntityManager, projectId: number) {
    return manager.getRepository(InvitationEntity).findOne({
      where: { project_id: projectId },
      order: { expires_at: "DESC" },
    });
  }
  expireUnused(manager: EntityManager, projectId: number) {
    return manager
      .getRepository(InvitationEntity)
      .update(
        { project_id: projectId, used_by: IsNull() },
        { expires_at: new Date().toISOString(), token_ciphertext: null },
      );
  }
}
