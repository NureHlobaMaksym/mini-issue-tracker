import { Injectable } from "@nestjs/common";
import type { EntityManager } from "typeorm";
import { CommentEntity } from "./comment.entity.js";
import type { CreateComment } from "./interfaces/create-comment.type.js";
@Injectable()
export class CommentRepository {
  create(manager: EntityManager, id: number, data: CreateComment) {
    return manager
      .getRepository(CommentEntity)
      .save({ ...data, issue_id: id, created_at: new Date().toISOString() });
  }
  async list(manager: EntityManager, id: number, limit?: number, offset = 0) {
    const [items, total] = await manager
      .getRepository(CommentEntity)
      .findAndCount({
        where: { issue_id: id },
        order: { created_at: "ASC", id: "ASC" },
        ...(limit !== undefined ? { take: limit, skip: offset } : {}),
      });
    return { items, total };
  }
}
