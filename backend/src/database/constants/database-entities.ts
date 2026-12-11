import { UserEntitySchema } from "../../modules/users/user.entity.js";
import { WorkspaceEntitySchema } from "../../modules/projects/entities/workspace.entity.js";
import { WorkspaceMemberEntitySchema } from "../../modules/projects/entities/workspace-member.entity.js";
import { ProjectEntitySchema } from "../../modules/projects/entities/project.entity.js";
import { ProjectMemberEntitySchema } from "../../modules/projects/entities/project-member.entity.js";
import { IssueEntitySchema } from "../../modules/issues/issue.entity.js";
import { CommentEntitySchema } from "../../modules/comments/comment.entity.js";
import { SessionEntitySchema } from "../../modules/auth/entities/session.entity.js";
import { InvitationEntitySchema } from "../../modules/invitations/invitation.entity.js";
export const DATABASE_ENTITIES = [
  UserEntitySchema,
  WorkspaceEntitySchema,
  WorkspaceMemberEntitySchema,
  ProjectEntitySchema,
  ProjectMemberEntitySchema,
  IssueEntitySchema,
  CommentEntitySchema,
  SessionEntitySchema,
  InvitationEntitySchema,
];
