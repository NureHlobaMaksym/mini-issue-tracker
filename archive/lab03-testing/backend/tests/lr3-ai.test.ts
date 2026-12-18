import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import type { Issue } from "../src/modules/issues/interfaces/issue.interface.js";
import { context } from "./context.js";

type App = Awaited<ReturnType<typeof createApp>>;

async function postIssue(app: App, payload: { title: string; description?: string; priority?: Issue["priority"] }) {
  const r = await app.inject({ method: "POST", url: "/issues", payload });
  assert.equal(r.statusCode, 201, payload.title);
  const issue = r.json() as Issue;
  assert.ok(Number.isInteger(issue.id) && issue.id > 0);
  assert.equal(issue.title, payload.title);
  return issue;
}

async function getIssue(app: App, id: number): Promise<Issue> {
  const r = await app.inject("/issues/" + id);
  assert.equal(r.statusCode, 200);
  const issue = r.json() as Issue;
  assert.equal(issue.id, id);
  return issue;
}

async function list(app: App, query = ""): Promise<Issue[]> {
  const r = await app.inject("/issues" + query);
  assert.equal(r.statusCode, 200);
  const items = r.json() as Issue[];
  assert.ok(Array.isArray(items));
  return items;
}

async function closeIssue(app: App, issue: Issue): Promise<Issue> {
  const r = await app.inject({
    method: "PATCH",
    url: "/issues/" + issue.id + "/status",
    payload: { status: "CLOSED" },
  });
  assert.equal(r.statusCode, 200);
  const closed = { ...issue, status: "CLOSED" as const };
  assert.deepEqual(await getIssue(app, issue.id), closed);
  return closed;
}

async function expect422(
  app: App,
  method: "POST" | "PATCH",
  url: string,
  payload: object,
) {
  const r = await app.inject({ method, url, payload });
  assert.equal(r.statusCode, 422, method + " " + url);
  const { error } = r.json();
  assert.equal(error.code, "validation_error");
  assert.match(error.message, /\S/);
  assert.match(error.field, /^body(?:\.|$)/);
}

async function afterRestart(
  app: App,
  dbPath: string,
  check: (restarted: App) => Promise<void>,
) {
  await app.close();
  const restarted = await createApp(dbPath);
  try {
    await restarted.ready();
    await check(restarted);
  } finally {
    await restarted.close();
  }
}

test("AI-01: description boundaries and rejected writes", async (t) => {
  const { app } = await context(t);
  const limit = " " + "😀".repeat(1998) + " ";
  const accepted: Issue[] = [];

  for (const description of ["", limit]) {
    const title = description === "" ? "Empty description" : "Full description";
    const issue = await postIssue(app, { title, description });
    assert.equal(issue.description, description);
    assert.deepEqual(await getIssue(app, issue.id), issue);
    accepted.push(issue);
  }

  const before = await list(app);
  assert.deepEqual(before, accepted);
  for (const description of [limit + "x", null]) {
    await expect422(app, "POST", "/issues", {
      title: "Invalid description",
      description,
    });
    assert.deepEqual(await list(app), before);
  }
});

test("AI-02: two valid filters have an empty intersection", async (t) => {
  const { app } = await context(t);
  const open = await postIssue(app, { title: "Open high", priority: "high" });
  const low = await postIssue(app, { title: "Closed low", priority: "low" });
  const closed = await closeIssue(app, low);

  assert.deepEqual(await list(app, "?status=OPEN"), [open]);
  assert.deepEqual(await list(app, "?priority=low"), [closed]);
  assert.deepEqual(await list(app, "?status=OPEN&priority=low"), []);
});

test("AI-03: equal timestamps use ascending IDs with filters", async (t) => {
  const { app } = await context(t);
  const now = Date.parse("2026-01-15T12:00:00.000Z");
  t.mock.timers.enable({ apis: ["Date"], now });

  const a = await postIssue(app, { title: "Zulu", priority: "high" });
  const b = await postIssue(app, { title: "Bravo", priority: "low" });
  const c = await postIssue(app, { title: "Alpha", priority: "high" });
  const d = await closeIssue(app, await postIssue(app, {
    title: "Delta",
    priority: "high",
  }));

  const rows = [a, b, c, d];
  assert.equal(new Set(rows.map((x) => x.id)).size, 4);
  assert.equal(new Set(rows.map((x) => x.created_at)).size, 1);
  assert.equal(Date.parse(a.created_at), now);
  const byId = (...items: Issue[]) => items.sort((x, y) => x.id - y.id);

  assert.deepEqual(await list(app), byId(a, b, c, d));
  assert.deepEqual(await list(app, "?status=OPEN"), byId(a, b, c));
  assert.deepEqual(await list(app, "?priority=high"), byId(a, c, d));
  assert.deepEqual(await list(app, "?status=OPEN&priority=high"), byId(a, c));
});

test("AI-04: invalid status bodies preserve the entire issue", async (t) => {
  const { app } = await context(t);
  const issue = await postIssue(app, { title: "Validate status", priority: "low" });
  const before = await getIssue(app, issue.id);
  assert.equal(before.status, "OPEN");
  assert.equal(before.priority, "low");

  for (const payload of [
    { status: "UNKNOWN" },
    { status: null },
    {},
    { status: "CLOSED", priority: "high" },
  ]) {
    await expect422(app, "PATCH", "/issues/" + issue.id + "/status", payload);
    assert.deepEqual(await getIssue(app, issue.id), before, JSON.stringify(payload));
  }
});

test("AI-05: rejected HIGH creates no issue across restart", async (t) => {
  const { app, dbPath } = await context(t);
  const control = await postIssue(app, { title: "Existing issue" });
  const before = await list(app);
  assert.deepEqual(before, [control]);

  await expect422(app, "POST", "/issues", {
    title: "Rejected priority",
    priority: "HIGH",
  });
  assert.deepEqual(await list(app), before);
  await afterRestart(app, dbPath, async (restarted) => {
    assert.deepEqual(await list(restarted), before);
  });
});

test("AI-06: Save button and O'Brien survive POST and GET exactly", async (t) => {
  const { app } = await context(t);
  const ids = new Set<number>();
  for (const title of ["Save button", "O'Brien"]) {
    const response = await app.inject({
      method: "POST",
      url: "/issues",
      payload: { title },
    });
    assert.equal(response.statusCode, 201, title);
    const issue = response.json() as Issue;
    assert.ok(Number.isInteger(issue.id) && issue.id > 0);
    ids.add(issue.id);

    const stored = await getIssue(app, issue.id);
    assert.equal(stored.title, title);
    assert.equal(issue.title, title);
    assert.deepEqual(stored, issue);
  }
  assert.equal(ids.size, 2);
});

test("AI-07: unknown assignee prevents a valid priority change", async (t) => {
  const { app } = await context(t);
  const issue = await postIssue(app, { title: "Assigned issue", priority: "medium" });
  const url = "/issues/" + issue.id;
  const assigned = await app.inject({
    method: "PATCH",
    url,
    payload: { assignee_id: 1 },
  });
  assert.equal(assigned.statusCode, 200);
  const before = await getIssue(app, issue.id);
  assert.equal(before.status, "OPEN");
  assert.equal(before.priority, "medium");
  assert.equal(before.assignee_id, 1);

  await expect422(app, "PATCH", url, { priority: "high", assignee_id: 999 });
  const after = await getIssue(app, issue.id);
  assert.equal(after.priority, "medium");
  assert.equal(after.assignee_id, 1);
  assert.deepEqual(after, before);
});

test("AI-08: failed mixed PATCH preserves pre-request state across restart", async (t) => {
  const { app, dbPath } = await context(t);
  const issue = await postIssue(app, {
    title: "Original title",
    description: "Keep this text",
    priority: "low",
  });
  const before = await getIssue(app, issue.id);
  assert.equal(before.title, "Original title");
  assert.equal(before.priority, "low");
  assert.equal(before.description, "Keep this text");
  assert.equal(before.status, "OPEN");

  await expect422(app, "PATCH", "/issues/" + issue.id, {
    title: "Replacement title",
    priority: "urgent",
  });
  assert.deepEqual(await getIssue(app, issue.id), before);
  await afterRestart(app, dbPath, async (restarted) => {
    assert.deepEqual(await getIssue(restarted, issue.id), before);
  });
});
