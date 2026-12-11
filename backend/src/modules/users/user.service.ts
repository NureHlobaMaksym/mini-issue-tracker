import { Inject, Injectable } from "@nestjs/common";
import { DatabaseService } from "../../database/database.service.js";
import { UserEntity } from "./user.entity.js";
@Injectable()
export class UserService {
  constructor(
    @Inject(DatabaseService)
    private database: DatabaseService,
  ) {}
  list(id: number) {
    return this.database.run(async (manager) => {
      const user = await manager
        .getRepository(UserEntity)
        .findOne({ where: { id }, select: { id: true, name: true } });
      return user ? [{ id: user.id, name: user.name }] : [];
    });
  }
}
