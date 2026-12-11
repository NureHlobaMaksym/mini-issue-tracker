import { EntitySchema } from "typeorm";
export class ProjectMemberEntity {
  declare user_id: number;
  declare project_id: number;
}
export const ProjectMemberEntitySchema = new EntitySchema<ProjectMemberEntity>({
  name: "ProjectMemberEntity",
  target: ProjectMemberEntity,
  tableName: "project_memberships",
  columns: {
    user_id: { type: Number, primary: true },
    project_id: { type: Number, primary: true },
  },
});
