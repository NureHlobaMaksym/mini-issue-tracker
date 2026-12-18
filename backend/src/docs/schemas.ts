import { ISSUE_PRIORITIES } from "../modules/issues/constants/issue-priorities.js";
import { ISSUE_STATUSES } from "../modules/issues/constants/issue-statuses.js";
import { TOKEN_PATTERN } from "../modules/auth/constants/crypto-settings.js";
import { FIELD_LIMITS as L } from "../shared/constants/field-limits.js";
import { ERROR_CODES } from "../shared/constants/error-codes.js";

export const ref = (name: string) => ({ $ref: "#/components/schemas/" + name });
const text = { type: "string" };
const timestamp = { ...text, format: "date-time" };
const count = { type: "integer", minimum: 0 };
export const id = {
  type: "integer",
  minimum: 1,
  maximum: Number.MAX_SAFE_INTEGER,
};
export const priority = { ...text, enum: ISSUE_PRIORITIES };
export const status = { ...text, enum: ISSUE_STATUSES };
export const token = { ...text, pattern: TOKEN_PATTERN.source };
const assignee_id = { ...id, nullable: true };
const title = {
  ...text,
  minLength: L.issueTitle.min,
  maxLength: L.issueTitle.max,
  description: "Кодові точки після trim, без нормалізації.",
};
const description = { ...text, maxLength: L.description };
const name = {
  ...text,
  minLength: L.name.min,
  maxLength: L.name.max,
  description: "Після trim, в кодових точках Unicode.",
};
const email = { ...text, format: "email", maxLength: L.email };
const password = {
  ...text,
  format: "password",
  writeOnly: true,
  minLength: 1,
  maxLength: L.password.max,
  description: "Довжина в кодових точках Unicode.",
};
const projectFields = {
  name: {
    ...text,
    minLength: L.projectName.min,
    maxLength: L.projectName.max,
    description: "Після trim, в кодових точках Unicode.",
  },
  description: {
    ...text,
    maxLength: L.projectDescription,
    description: "В кодових точках Unicode.",
  },
};
const input = { title, description, priority, assignee_id };
const comment = {
  author_id: id,
  text: {
    ...text,
    minLength: 1,
    maxLength: L.comment,
    pattern: "\\S",
    description: "Кодові точки, включно з крайніми пробілами.",
  },
};
const list = (name: string) => ({ type: "array", items: ref(name) });
const object = (
  properties: Record<string, object>,
  required = Object.keys(properties),
) => ({
  type: "object",
  additionalProperties: false,
  properties,
  ...(required.length ? { required } : {}),
});
const page = (name: string) => object({ items: list(name), total: count });
const update = (fields: Record<string, object>) => ({
  ...object(fields, []),
  minProperties: 1,
});
const invitation = { token, expires_at: timestamp, fingerprint: token };
const user = ref("Account");
export const schemas = {
  Empty: object({}),
  Ok: object({ ok: { type: "boolean", enum: [true] } }),
  Health: object({ status: { ...text, enum: ["ok"] } }),
  Error: object({
    error: object(
      {
        code: { ...text, enum: Object.values(ERROR_CODES) },
        message: { ...text, minLength: 1 },
        field: text,
      },
      ["code", "message"],
    ),
  }),
  Register: object(
    {
      name,
      email,
      password: { ...password, minLength: L.password.min },
      invite_token: token,
    },
    ["name", "email", "password"],
  ),
  Login: object({ email, password }),
  Profile: object({ name }),
  Account: object({ id, name, email }),
  Session: object({ user }),
  User: object({ id, name }),
  Users: list("User"),
  Members: page("User"),
  NewProject: object(projectFields, ["name"]),
  ProjectPatch: update(projectFields),
  Project: object({
    id,
    workspace_id: id,
    owner_id: id,
    ...projectFields,
    created_at: timestamp,
    updated_at: timestamp,
    deleted_at: { ...timestamp, nullable: true },
  }),
  Projects: page("Project"),
  Invitation: object(invitation),
  InvitationStatus: {
    oneOf: [
      object({
        active: { type: "boolean", enum: [true] },
        ...invitation,
        reason: { type: "string", nullable: true, enum: [null] },
      }),
      object({
        active: { type: "boolean", enum: [false] },
        expires_at: { ...timestamp, nullable: true },
        fingerprint: { ...token, nullable: true },
        reason: { ...text, enum: ["missing", "expired", "used"] },
      }),
    ],
  },
  Preview: object({ project_name: projectFields.name, expires_at: timestamp }),
  Accept: object({ token }),
  Accepted: object({ project_id: id, user }),
  NewIssue: object(
    {
      ...input,
      description: { ...description, default: "" },
      priority: { ...priority, default: "medium" },
      assignee_id: { ...assignee_id, default: null },
    },
    ["title"],
  ),
  IssuePatch: update(input),
  Status: object({ status }),
  Issue: object({
    id,
    display_number: id,
    ...input,
    status,
    created_at: timestamp,
  }),
  Issues: list("Issue"),
  IssuePage: page("Issue"),
  Statistics: object({
    total: count,
    open: count,
    in_progress: count,
    closed: count,
  }),
  NewComment: object(comment),
  Comment: object({ id, issue_id: id, ...comment, created_at: timestamp }),
  Comments: list("Comment"),
  CommentPage: page("Comment"),
};
