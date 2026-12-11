import { EntitySchema } from "typeorm";
export class WorkspaceMemberEntity {
  declare user_id: number;
  declare workspace_id: number;
}
export const WorkspaceMemberEntitySchema =
  new EntitySchema<WorkspaceMemberEntity>({
    name: "WorkspaceMemberEntity",
    target: WorkspaceMemberEntity,
    tableName: "memberships",
    columns: {
      user_id: { type: Number, primary: true },
      workspace_id: { type: Number, primary: true },
    },
  });
