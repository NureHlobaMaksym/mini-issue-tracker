import { EntitySchema } from "typeorm";
export class InvitationEntity {
  declare token_hash: string;
  declare token_ciphertext: string | null;
  declare workspace_id: number;
  declare project_id: number;
  declare created_by: number;
  declare expires_at: string;
  declare used_by: number | null;
}
export const InvitationEntitySchema = new EntitySchema<InvitationEntity>({
  name: "InvitationEntity",
  target: InvitationEntity,
  tableName: "invitations",
  columns: {
    token_hash: { type: String, primary: true },
    token_ciphertext: { type: String, nullable: true },
    workspace_id: { type: Number },
    project_id: { type: Number },
    created_by: { type: Number },
    expires_at: { type: String },
    used_by: { type: Number, nullable: true },
  },
});
