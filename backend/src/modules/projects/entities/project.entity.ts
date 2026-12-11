import { EntitySchema } from "typeorm";
export class ProjectEntity {
  declare id: number;
  declare workspace_id: number;
  declare owner_id: number;
  declare name: string;
  declare description: string;
  declare created_at: string;
  declare updated_at: string;
  declare deleted_at: string | null;
}
export const ProjectEntitySchema = new EntitySchema<ProjectEntity>({
  name: "ProjectEntity",
  target: ProjectEntity,
  tableName: "projects",
  columns: {
    id: { type: Number, primary: true, generated: true },
    workspace_id: { type: Number },
    owner_id: { type: Number },
    name: { type: String },
    description: { type: String },
    created_at: { type: String },
    updated_at: { type: String },
    deleted_at: { type: String, nullable: true },
  },
});
