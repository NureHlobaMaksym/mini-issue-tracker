import { EntitySchema } from "typeorm";
export class UserEntity {
  declare id: number;
  declare name: string;
  declare email: string | null;
  declare password_hash: string | null;
}
export const UserEntitySchema = new EntitySchema<UserEntity>({
  name: "UserEntity",
  target: UserEntity,
  tableName: "users",
  columns: {
    id: { type: Number, primary: true, generated: true },
    name: { type: String },
    email: { type: String, nullable: true },
    password_hash: { type: String, nullable: true },
  },
});
