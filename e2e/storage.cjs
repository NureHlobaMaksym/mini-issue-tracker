const assert = require("node:assert/strict");
const Database = require("better-sqlite3");
const db = new Database(process.argv[2], {
  readonly: true,
  fileMustExist: true,
});
try {
  const title = "😀".repeat(120);
  const description = "Ї’Є𐍈" + "😄".repeat(1996);
  const prefix = "  п'ять, п’ять е\u0301 ";
  const note = prefix + "🧪".repeat(999 - [...prefix].length) + " ";
  const issues = db
    .prepare("SELECT id, title, description FROM issues WHERE title = ?")
    .all(title);
  assert.equal(issues.length, 2);
  for (const row of issues) {
    assert.equal(row.title, title);
    assert.equal(row.description, description);
  }
  const rows = db
    .prepare("SELECT issue_id, text FROM comments WHERE text = ?")
    .all(note);
  assert.equal(rows.length, 1);
  assert.ok(issues.some((row) => row.id === rows[0].issue_id));
  assert.equal(rows[0].text, note);
  console.log(
    "Read-only SQLite: exact titles and descriptions on both created and edited issues, one matching comment with edge spaces and combining mark.",
  );
} finally {
  db.close();
}
