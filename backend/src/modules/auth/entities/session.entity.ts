import { EntitySchema } from "typeorm";
export class SessionEntity {
  declare token_hash: string;
  declare user_id: number;
  declare workspace_id: number;
  declare expires_at: string;
}
export const SessionEntitySchema = new EntitySchema<SessionEntity>({
  name: "SessionEntity",
  target: SessionEntity,
  tableName: "sessions",
  columns: {
    token_hash: { type: String, primary: true },
    user_id: { type: Number },
    workspace_id: { type: Number },
    expires_at: { type: String },
  },
});
