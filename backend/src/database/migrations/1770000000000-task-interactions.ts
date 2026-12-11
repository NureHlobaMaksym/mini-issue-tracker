import type { MigrationInterface, QueryRunner } from "typeorm";
export class TaskInteractions1770000000000 implements MigrationInterface {
  async up(runner: QueryRunner) {
    if (!(await runner.hasColumn("issues", "deleted_at")))
      await runner.query("ALTER TABLE issues ADD COLUMN deleted_at TEXT");
    if (!(await runner.hasColumn("invitations", "token_ciphertext")))
      await runner.query(
        "ALTER TABLE invitations ADD COLUMN token_ciphertext TEXT",
      );
    await runner.query(
      "CREATE INDEX IF NOT EXISTS issues_active_project_order ON issues(project_id,deleted_at,created_at,id)",
    );
    await runner.query(
      "CREATE UNIQUE INDEX IF NOT EXISTS invitations_single_active ON invitations(project_id) WHERE used_by IS NULL AND token_ciphertext IS NOT NULL",
    );
  }
  async down() {
    throw new Error("Відновлення цієї міграції виконується з резервної копії.");
  }
}
