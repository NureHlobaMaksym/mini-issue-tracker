// Standalone preparation controls for compiled R0 and its three direct descendants.
// node scripts/lr3/mutation-control.cjs m1 r0|candidate|mutant ../lab03-m1 output.json
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync } = require("node:child_process");
const { pathToFileURL } = require("node:url");
const { createHash } = require("node:crypto");

const base = "b72512dc4ce1beafacfa08e7c57a44940c396a8f";
const [scenario, phase, directory, output] = process.argv.slice(2);
assert.ok(["m1", "m2", "m3"].includes(scenario));
assert.ok(["r0", "candidate", "mutant"].includes(phase));
const root = path.resolve(directory);
const git = (...args) =>
  execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
const head = git("rev-parse", "HEAD");
const branch = git("branch", "--show-current");
const changed = git("diff", "--name-only", base, "--")
  .split("\n")
  .filter(Boolean);
const target = {
  m1: ["constants/status-transitions.ts"],
  m2: ["issue.controller.ts", "issue.service.ts"],
  m3: ["issue.repository.ts"],
}[scenario].map((s) => "backend/src/modules/issues/" + s);
const mutated = phase !== "r0";
if (phase === "mutant") {
  assert.equal(git("show", "-s", "--format=%P", head), base);
} else {
  assert.equal(head, base);
}
assert.deepEqual(changed, mutated ? target : []);
if (phase !== "candidate")
  assert.equal(git("status", "--porcelain=v1", "-uall"), "");
assert.ok(!fs.existsSync(output), "Choose a new log path");
const sha = (file) =>
  createHash("sha256")
    .update(fs.readFileSync(path.join(root, file)))
    .digest("hex");
const compiled = target.map((f) =>
  f.replace("/src/", "/dist/").replace(/\.ts$/, ".js"),
);
const files = [
  ...target,
  ...compiled,
  "backend/dist/app.js",
  "package-lock.json",
];
const log = {
  scenario,
  phase,
  base,
  head,
  branch,
  worktree: path.basename(root),
  changed,
  sha256: Object.fromEntries(files.map((file) => [file, sha(file)])),
  started: new Date().toISOString(),
  node: process.version,
  sqlite: process.versions.sqlite,
  transport: "Fastify.inject",
  exchanges: [],
};
let app;
async function request(step, method, url, expectedStatus, payload) {
  const response = await app.inject({ method, url, payload });
  const result = {
    statusCode: response.statusCode,
    headers: response.headers,
    body: response.json(),
  };
  log.exchanges.push({
    step,
    request: { method, url, payload },
    response: result,
  });
  assert.equal(result.statusCode, expectedStatus, step);
  return result.body;
}
async function create(step, payload, title = payload.title) {
  const item = await request(step, "POST", "/issues", 201, payload);
  assert.ok(Number.isInteger(item.id) && item.id > 0);
  assert.ok(Number.isFinite(Date.parse(item.created_at)));
  assert.deepEqual(item, {
    id: item.id,
    title,
    description: payload.description ?? "",
    priority: payload.priority ?? "medium",
    assignee_id: null,
    status: "OPEN",
    created_at: item.created_at,
  });
  return item;
}
const url = (item) => "/issues/" + item.id;
async function read(step, item) {
  const stored = await request(step, "GET", url(item), 200);
  assert.deepEqual(stored, item, step);
  return stored;
}
async function update(step, item, fields) {
  const expected = { ...item, ...fields };
  const path = url(item) + ("status" in fields ? "/status" : "");
  assert.deepEqual(await request(step, "PATCH", path, 200, fields), expected);
  return expected;
}
async function reject(step, item, payload, status, field) {
  const { error } = await request(step, "PATCH", url(item), status, payload);
  assert.equal(
    error.code,
    { 422: "validation_error", 409: "state_conflict", 404: "issue_not_found" }[
      status
    ],
  );
  if (field) assert.equal(error.field, field);
  await read(step + ".get", item);
}
async function m1() {
  const states = ["OPEN", "IN_PROGRESS", "CLOSED"];
  // Each pair starts with a fresh issue. Record the target pair first.
  const matrix = [];
  let first;
  for (const from of ["CLOSED", "OPEN", "IN_PROGRESS"]) {
    for (const to of states) {
      const pair = from + " -> " + to;
      let item = await create(pair + ".create", { title: "Workflow " + pair });
      if (from !== "OPEN")
        item = await update(pair + ".setup", item, { status: from });
      const allowed =
        from === "OPEN" ||
        from === to ||
        (from === "IN_PROGRESS" && to === "CLOSED") ||
        (mutated && from === "CLOSED" && to === "OPEN");
      const response = await request(
        pair,
        "PATCH",
        url(item) + "/status",
        allowed ? 200 : 409,
        { status: to },
      );
      const statusCode = log.exchanges.at(-1).response.statusCode;
      const expected = allowed ? { ...item, status: to } : item;
      if (allowed) assert.deepEqual(response, expected);
      else assert.equal(response.error.code, "state_conflict");
      const stored = await read(pair + ".get", expected);
      first ??= stored;
      matrix.push({ from, to, statusCode, stored: stored.status });
      if (from === "CLOSED" && to === "CLOSED") {
        await reject("closed.title", item, { title: "Still closed" }, 409);
        await reject("closed.assignee", item, { assignee_id: 1 }, 409);
      }
    }
  }
  const bad = await request(
    "invalid.status",
    "PATCH",
    url(first) + "/status",
    422,
    { status: "UNKNOWN" },
  );
  assert.equal(bad.error.field, "body.status");
  await read("invalid.status.get", first);
  return { matrix };
}
async function m2(dbPath) {
  const created = await create("create", {
    title: "Priority control",
    priority: "medium",
  });
  const item = await update("assign", created, { assignee_id: 1 });
  const before = await read("before", item);
  const bad = { priority: "high", assignee_id: 999 };
  const result = await request("mixed", "PATCH", url(item), 422, bad);
  const statusCode = log.exchanges.at(-1).response.statusCode;
  assert.equal(result.error.code, "validation_error");
  assert.equal(result.error.field, "body.assignee_id");
  const after = await read(
    "after",
    mutated ? { ...before, priority: "high" } : before,
  );
  // A second read-only connection can see only the committed change.
  const { DatabaseSync } = require("node:sqlite");
  const reader = new DatabaseSync(dbPath, { readOnly: true });
  let persisted;
  try {
    persisted = {
      ...reader.prepare("SELECT * FROM issues WHERE id = ?").get(item.id),
    };
    assert.deepEqual(persisted, after);
  } finally {
    reader.close();
  }
  const other = await create("other.create", { title: "Unaffected issue" });
  await reject(
    "invalid.priority",
    other,
    { title: "New title", priority: "urgent" },
    422,
    "body.priority",
  );
  await reject(
    "invalid.assignee",
    other,
    { assignee_id: 3 },
    422,
    "body.assignee_id",
  );
  await reject(
    "string.assignee",
    other,
    { priority: "high", assignee_id: "1" },
    422,
    "body.assignee_id",
  );
  await reject("extra.field", other, { ...bad, extra: true }, 422);
  const ok = await update("valid.pair", other, {
    priority: "low",
    assignee_id: 2,
  });
  await read("valid.pair.get", ok);
  const closed = await update("close", ok, { status: "CLOSED" });
  await reject("closed.invalid", closed, bad, 422, "body.assignee_id");
  await reject(
    "closed.valid",
    closed,
    { priority: "high", assignee_id: 1 },
    409,
  );
  await request("missing.invalid", "PATCH", "/issues/999", 422, bad);
  await request("missing.valid", "PATCH", "/issues/999", 404, {
    priority: "high",
    assignee_id: 1,
  });
  await read("target.final", after);
  return { before, statusCode, after, persisted };
}
async function m3() {
  const names = [];
  for (const title of ["Save button", "O'Brien"]) {
    const expected = mutated && title === "O'Brien" ? "OBrien" : title;
    const item = await create("title.post", { title }, expected);
    const statusCode = log.exchanges.at(-1).response.statusCode;
    const stored = await read("title.get", item);
    names.push({
      input: title,
      statusCode,
      returned: item.title,
      id: item.id,
      stored: stored.title,
    });
  }
  assert.notEqual(names[0].id, names[1].id);
  const other = await create(
    "other.fields",
    {
      title: "  Control issue  ",
      description: "O'Brien",
      priority: "high",
    },
    "Control issue",
  );
  await read("other.fields.get", other);
  const edited = await update("edit.title", other, { title: "O'Brien" });
  await read("edit.title.get", edited);
  const before = await request("list.before", "GET", "/issues", 200);
  assert.equal(before.length, 3);
  const bad = await request("short.title", "POST", "/issues", 422, {
    title: "AB",
  });
  assert.equal(bad.error.field, "body.title");
  assert.deepEqual(await request("list.after", "GET", "/issues", 200), before);
  return { names };
}
async function main() {
  const { createApp } = await import(
    pathToFileURL(path.join(root, "backend/dist/app.js")).href
  );
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lr3-control-"));
  const dbPath = path.join(tmp, "control.db");
  log.database = path.basename(tmp) + "/control.db";
  try {
    assert.ok(!fs.existsSync(dbPath));
    app = await createApp(dbPath);
    await app.ready();
    assert.equal(app.server.listening, false);
    log.ready = true;
    log.listening = app.server.listening;
    log.observed = await { m1, m2, m3 }[scenario](dbPath);
    log.passed = true;
  } finally {
    if (app) await app.close();
    fs.rmSync(tmp, { recursive: true, force: true });
    log.cleaned = !fs.existsSync(tmp);
    assert.ok(log.cleaned);
  }
}
main()
  .catch((err) => {
    log.passed = false;
    log.error = err.message;
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => {
    log.finished = new Date().toISOString();
    fs.writeFileSync(output, JSON.stringify(log, null, 2) + "\n", {
      flag: "wx",
    });
    console.log(
      scenario,
      phase,
      head,
      log.exchanges.length,
      "requests",
      log.passed ? "OK" : "FAILED",
    );
  });
