import { EntitySchema } from "typeorm";
export class WorkspaceEntity {
  declare id: number;
  declare name: string;
}
export const WorkspaceEntitySchema = new EntitySchema<WorkspaceEntity>({
  name: "WorkspaceEntity",
  target: WorkspaceEntity,
  tableName: "workspaces",
  columns: {
    id: { type: Number, primary: true, generated: true },
    name: { type: String },
  },
});
