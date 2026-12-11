import type { MigrationInterface, QueryRunner } from "typeorm";
import { LEGACY_RECORDS } from "../../shared/constants/legacy-records.js";
export class ApplicationProjects1760000000000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await runner.query(
      `CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY,name TEXT NOT NULL)`,
    );
    for (const user of LEGACY_RECORDS.users)
      await runner.query("INSERT OR IGNORE INTO users(id,name) VALUES(?,?)", [
        user.id,
        user.name,
      ]);
    await runner.query(
      `CREATE TABLE IF NOT EXISTS workspaces(id INTEGER PRIMARY KEY AUTOINCREMENT,name TEXT NOT NULL)`,
    );
    await runner.query(
      "INSERT OR IGNORE INTO workspaces(id,name) VALUES(?,?)",
      [LEGACY_RECORDS.workspaceId, "Initial workspace"],
    );
    await runner.query(
      `CREATE TABLE IF NOT EXISTS memberships(user_id INTEGER NOT NULL REFERENCES users(id),workspace_id INTEGER NOT NULL REFERENCES workspaces(id),PRIMARY KEY(user_id,workspace_id))`,
    );
    for (const user of LEGACY_RECORDS.users)
      await runner.query(
        "INSERT OR IGNORE INTO memberships(user_id,workspace_id) VALUES(?,?)",
        [user.id, LEGACY_RECORDS.workspaceId],
      );
    if (!(await runner.hasColumn("users", "email")))
      await runner.query("ALTER TABLE users ADD COLUMN email TEXT");
    if (!(await runner.hasColumn("users", "password_hash")))
      await runner.query("ALTER TABLE users ADD COLUMN password_hash TEXT");
    await runner.query(
      "CREATE UNIQUE INDEX IF NOT EXISTS users_email ON users(email) WHERE email IS NOT NULL",
    );
    await runner.query(
      `CREATE TABLE IF NOT EXISTS issues(id INTEGER PRIMARY KEY AUTOINCREMENT,title TEXT NOT NULL,description TEXT NOT NULL DEFAULT '',status TEXT NOT NULL DEFAULT 'OPEN' CHECK(status IN ('OPEN','IN_PROGRESS','CLOSED')),priority TEXT NOT NULL DEFAULT 'medium' CHECK(priority IN ('low','medium','high')),assignee_id INTEGER REFERENCES users(id),created_at TEXT NOT NULL,workspace_id INTEGER REFERENCES workspaces(id))`,
    );
    if (!(await runner.hasColumn("issues", "workspace_id")))
      await runner.query(
        "ALTER TABLE issues ADD COLUMN workspace_id INTEGER REFERENCES workspaces(id)",
      );
    await runner.query(
      "UPDATE issues SET workspace_id=? WHERE workspace_id IS NULL",
      [LEGACY_RECORDS.workspaceId],
    );
    await runner.query(
      `CREATE TABLE IF NOT EXISTS comments(id INTEGER PRIMARY KEY AUTOINCREMENT,issue_id INTEGER NOT NULL REFERENCES issues(id),author_id INTEGER NOT NULL REFERENCES users(id),text TEXT NOT NULL,created_at TEXT NOT NULL)`,
    );
    await runner.query(
      `CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,user_id INTEGER NOT NULL REFERENCES users(id),workspace_id INTEGER NOT NULL REFERENCES workspaces(id),expires_at TEXT NOT NULL)`,
    );
    await runner.query(
      `CREATE TABLE IF NOT EXISTS invitations(token_hash TEXT PRIMARY KEY,workspace_id INTEGER NOT NULL REFERENCES workspaces(id),created_by INTEGER NOT NULL REFERENCES users(id),expires_at TEXT NOT NULL,used_by INTEGER REFERENCES users(id))`,
    );
    await runner.query(
      `CREATE TABLE IF NOT EXISTS projects(id INTEGER PRIMARY KEY AUTOINCREMENT,workspace_id INTEGER NOT NULL REFERENCES workspaces(id),owner_id INTEGER NOT NULL REFERENCES users(id),name TEXT NOT NULL,description TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL,updated_at TEXT NOT NULL,deleted_at TEXT)`,
    );
    await runner.query(
      `CREATE TABLE IF NOT EXISTS project_memberships(user_id INTEGER NOT NULL REFERENCES users(id),project_id INTEGER NOT NULL REFERENCES projects(id),PRIMARY KEY(user_id,project_id))`,
    );
    if (!(await runner.hasColumn("issues", "project_id")))
      await runner.query(
        "ALTER TABLE issues ADD COLUMN project_id INTEGER REFERENCES projects(id)",
      );
    if (!(await runner.hasColumn("invitations", "project_id")))
      await runner.query(
        "ALTER TABLE invitations ADD COLUMN project_id INTEGER REFERENCES projects(id)",
      );
    const workspaces = (await runner.query("SELECT id FROM workspaces")) as {
      id: number;
    }[];
    const now = new Date().toISOString();
    for (const workspace of workspaces) {
      const exists = (await runner.query(
        "SELECT id FROM projects WHERE workspace_id=? ORDER BY id LIMIT 1",
        [workspace.id],
      )) as {
        id: number;
      }[];
      const issues = (await runner.query(
        "SELECT id FROM issues WHERE workspace_id=? LIMIT 1",
        [workspace.id],
      )) as {
        id: number;
      }[];
      if (
        !exists.length &&
        (issues.length || workspace.id === LEGACY_RECORDS.workspaceId)
      ) {
        const owner =
          (
            await runner.query(
              "SELECT user_id FROM memberships WHERE workspace_id=? ORDER BY user_id LIMIT 1",
              [workspace.id],
            )
          )[0]?.user_id ?? LEGACY_RECORDS.actorId;
        await runner.query(
          "INSERT INTO projects(workspace_id,owner_id,name,description,created_at,updated_at) VALUES(?,?,?,?,?,?)",
          [workspace.id, owner, "Заявки", "", now, now],
        );
      }
      const project = (
        await runner.query(
          "SELECT id FROM projects WHERE workspace_id=? ORDER BY id LIMIT 1",
          [workspace.id],
        )
      )[0] as
        | {
            id: number;
          }
        | undefined;
      if (project) {
        await runner.query(
          "INSERT OR IGNORE INTO project_memberships(user_id,project_id) SELECT user_id,? FROM memberships WHERE workspace_id=?",
          [project.id, workspace.id],
        );
        await runner.query(
          "UPDATE issues SET project_id=? WHERE workspace_id=? AND project_id IS NULL",
          [project.id, workspace.id],
        );
        await runner.query(
          "UPDATE invitations SET project_id=? WHERE workspace_id=? AND project_id IS NULL",
          [project.id, workspace.id],
        );
      }
    }
    await runner.query(
      "CREATE INDEX IF NOT EXISTS issues_project_order ON issues(project_id,status,created_at,id)",
    );
    await runner.query(
      "CREATE INDEX IF NOT EXISTS comments_order ON comments(issue_id,created_at,id)",
    );
    await runner.query(
      "CREATE INDEX IF NOT EXISTS projects_order ON projects(created_at,id)",
    );
  }
  async down() {
    throw new Error(
      "Міграція зберігає наявні дані. Відновлення — з резервної копії.",
    );
  }
}
