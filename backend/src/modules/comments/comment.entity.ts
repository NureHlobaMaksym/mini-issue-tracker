import { EntitySchema } from "typeorm";
export class CommentEntity {
  declare id: number;
  declare issue_id: number;
  declare author_id: number;
  declare text: string;
  declare created_at: string;
}
export const CommentEntitySchema = new EntitySchema<CommentEntity>({
  name: "CommentEntity",
  target: CommentEntity,
  tableName: "comments",
  columns: {
    id: { type: Number, primary: true, generated: true },
    issue_id: { type: Number },
    author_id: { type: Number },
    text: { type: String },
    created_at: { type: String },
  },
});
