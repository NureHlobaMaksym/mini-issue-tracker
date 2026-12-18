import assert from "node:assert/strict";
import { test } from "node:test";
import { createApp } from "../src/app.js";
import type { Comment } from "../src/modules/comments/interfaces/comment.interface.js";
import type { Issue } from "../src/modules/issues/interfaces/issue.interface.js";
import { context } from "./context.js";

type App = Awaited<ReturnType<typeof createApp>>;
type NewIssue = Pick<Issue, "title"> &
  Partial<Pick<Issue, "description" | "priority">>;
type Method = "GET" | "POST" | "PATCH";
const instant = Date.parse("2026-01-15T12:00:00Z");

async function request<T = unknown>(
  app: App,
  method: Method,
  url: string,
  status: number,
  payload?: object,
): Promise<T> {
  const response = await app.inject({ method, url, payload });
  assert.equal(
    response.statusCode,
    status,
    `${method} ${url}: ${response.body}`,
  );
  return response.json() as T;
}

async function expectError(
  app: App,
  method: Method,
  url: string,
  expected: { status: 404 | 409 } | { status: 422; field: string },
  payload?: object,
) {
  const codes = {
    404: "issue_not_found",
    409: "state_conflict",
    422: "validation_error",
  };
  const { error } = await request<{
    error: { code: string; message: string; field?: string };
  }>(app, method, url, expected.status, payload);
  assert.equal(error.code, codes[expected.status], url);
  assert.match(error.message, /\p{L}{2,}/u, url);
  assert.notEqual(error.message.trim(), error.code, url);
  if (expected.status === 422) assert.equal(error.field, expected.field, url);
}

function checkGeneratedFields(row: Issue | Comment) {
  assert.ok(Number.isInteger(row.id) && row.id > 0);
  assert.match(
    row.created_at,
    /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/,
  );
  const time = Date.parse(row.created_at);
  assert.ok(Number.isFinite(time));
  // Reject invalid calendar dates that Date.parse silently normalizes.
  assert.equal(
    new Date(time).toISOString().slice(0, 19),
    row.created_at.slice(0, 19),
  );
}

async function createIssue(
  app: App,
  input: NewIssue,
  title = input.title,
): Promise<Issue> {
  const created = await request<Issue>(app, "POST", "/issues", 201, input);
  checkGeneratedFields(created);
  const expected: Issue = {
    id: created.id,
    title,
    description: input.description ?? "",
    priority: input.priority ?? "medium",
    status: "OPEN",
    assignee_id: null,
    created_at: created.created_at,
  };
  assert.deepEqual(created, expected);
  return expected;
}

async function readIssue(app: App, expected: Issue) {
  const stored = await request<Issue>(
    app,
    "GET",
    `/issues/${expected.id}`,
    200,
  );
  assert.deepEqual(stored, expected);
  return stored;
}

async function patchAndRead(
  app: App,
  before: Issue,
  change:
    | Pick<Issue, "status">
    | Pick<Issue, "assignee_id">
    | Pick<Issue, "description">,
) {
  const url = `/issues/${before.id}` + ("status" in change ? "/status" : "");
  const expected = { ...before, ...change };
  const response = await request<Issue>(app, "PATCH", url, 200, change);
  assert.deepEqual(response, expected);
  return readIssue(app, expected);
}

async function addComment(
  app: App,
  issueId: number,
  authorId: 1 | 2,
  text: string,
) {
  const input = { author_id: authorId, text };
  const url = `/issues/${issueId}/comments`;
  const created = await request<Comment>(app, "POST", url, 201, input);
  checkGeneratedFields(created);
  const expected: Comment = {
    id: created.id,
    issue_id: issueId,
    ...input,
    created_at: created.created_at,
  };
  assert.deepEqual(created, expected);
  return expected;
}

test("S-01: normalized Unicode titles, defaults and rejected writes", async (t) => {
  const { app } = await context(t);
  t.mock.timers.enable({ apis: ["Date"], now: instant });
  const accepted: Issue[] = [];
  for (const title of ["Помилка входу", "😀".repeat(3), "😀".repeat(120)]) {
    const issue = await createIssue(app, { title: `  ${title}  ` }, title);
    assert.equal(Date.parse(issue.created_at), instant);
    await readIssue(app, issue);
    accepted.push(issue);
  }
  assert.equal(
    new Set(accepted.map((issue) => issue.id)).size,
    accepted.length,
  );
  const before = await request<Issue[]>(app, "GET", "/issues", 200);
  assert.deepEqual(
    before,
    [...accepted].sort((a, b) => a.id - b.id),
  );
  for (const length of [2, 121]) {
    await expectError(
      app,
      "POST",
      "/issues",
      { status: 422, field: "body.title" },
      {
        title: `  ${"😀".repeat(length)}  `,
      },
    );
    assert.deepEqual(await request(app, "GET", "/issues", 200), before);
  }
});

test("S-02: missing issue and field-specific filter errors", async (t) => {
  const { app } = await context(t);
  const issue = await createIssue(app, { title: "Control issue" });
  await readIssue(app, issue);
  await expectError(app, "GET", `/issues/${issue.id + 1}`, { status: 404 });

  for (const [query, field] of [
    ["priority=HIGH", "query.priority"],
    ["priority=", "query.priority"],
    ["status=UNKNOWN", "query.status"],
    ["priority=high&priority=high", "query.priority"],
    ["status=OPEN&status=CLOSED", "query.status"],
    ["status=OPEN&sort=id", "query.sort"],
  ] as const) {
    await expectError(app, "GET", `/issues?${query}`, { status: 422, field });
  }
});

test("S-03: CLOSED preserves title and assignee after each conflict", async (t) => {
  const { app } = await context(t);
  const issue = await createIssue(app, { title: "Original title" });
  const assigned = await patchAndRead(app, issue, { assignee_id: 1 });
  const closed = await patchAndRead(app, assigned, { status: "CLOSED" });
  for (const change of [
    { title: "New title" },
    { assignee_id: 2 },
    { assignee_id: null },
  ]) {
    await expectError(
      app,
      "PATCH",
      `/issues/${closed.id}`,
      { status: 409 },
      change,
    );
    await readIssue(app, closed);
  }
});

test("S-04: clearing description preserves every other field", async (t) => {
  const { app } = await context(t);
  const issue = await createIssue(app, {
    title: "Keep title",
    description: "Remove only this text",
    priority: "high",
  });
  const before = await patchAndRead(app, issue, { assignee_id: 2 });
  await patchAndRead(app, before, { description: "" });
});

test("S-05: each self-transition preserves the full stored issue", async (t) => {
  const { app } = await context(t);
  for (const status of ["OPEN", "IN_PROGRESS", "CLOSED"] as const) {
    const issue = await createIssue(app, {
      title: `Repeat ${status}`,
      description: "Keep this description",
      priority: "low",
    });
    const assigned = await patchAndRead(app, issue, { assignee_id: 1 });
    const before =
      status === "OPEN"
        ? assigned
        : await patchAndRead(app, assigned, { status });
    assert.equal(before.status, status);
    const response = await request<Issue>(
      app,
      "PATCH",
      `/issues/${issue.id}/status`,
      200,
      { status },
    );
    assert.deepEqual(response, before);
    await readIssue(app, before);
  }
});

test("S-06: CLOSED comment lifecycle, missing issue and invalid author", async (t) => {
  const { app } = await context(t);
  t.mock.timers.enable({ apis: ["Date"], now: instant - 1000 });
  const issue = await createIssue(app, { title: "Discussion" });
  const url = `/issues/${issue.id}/comments`;
  assert.deepEqual(await request(app, "GET", url, 200), []);
  const closed = await patchAndRead(app, issue, { status: "CLOSED" });

  t.mock.timers.setTime(instant);
  const first = await addComment(app, issue.id, 1, "Перший коментар");
  t.mock.timers.setTime(instant + 1000);
  const second = await addComment(app, issue.id, 2, "  Другий коментар  ");
  assert.notEqual(first.id, second.id);
  assert.equal(Date.parse(first.created_at), instant);
  assert.equal(Date.parse(second.created_at), instant + 1000);
  const expected = [first, second];
  assert.deepEqual(await request(app, "GET", url, 200), expected);
  await readIssue(app, closed);

  const missing = `/issues/${issue.id + 1}/comments`;
  await expectError(
    app,
    "POST",
    missing,
    { status: 404 },
    { author_id: 1, text: "Valid text" },
  );
  await expectError(app, "GET", missing, { status: 404 });
  await expectError(
    app,
    "POST",
    url,
    { status: 422, field: "body.author_id" },
    {
      author_id: 3,
      text: "Unknown author",
    },
  );
  assert.deepEqual(await request(app, "GET", url, 200), expected);
  await readIssue(app, closed);
});

test("S-07: raw comment length includes spaces and tied times use ID order", async (t) => {
  const { app } = await context(t);
  t.mock.timers.enable({ apis: ["Date"], now: instant });
  const issue = await createIssue(app, { title: "Comment boundaries" });
  const url = `/issues/${issue.id}/comments`;
  const text = " " + "😀".repeat(998) + " ";
  const tooLong = text + " ";
  assert.equal([...text].length, 1000);
  assert.equal([...tooLong].length, 1001);
  assert.ok([...tooLong.trim()].length <= 1000);

  const first = await addComment(app, issue.id, 2, text);
  const second = await addComment(app, issue.id, 1, "Another comment");
  assert.notEqual(first.id, second.id);
  assert.equal(first.created_at, second.created_at);
  assert.equal(Date.parse(first.created_at), instant);
  const expected = [first, second].sort((a, b) => a.id - b.id);
  assert.deepEqual(await request(app, "GET", url, 200), expected);
  await expectError(
    app,
    "POST",
    url,
    { status: 422, field: "body.text" },
    {
      author_id: 2,
      text: tooLong,
    },
  );
  assert.deepEqual(await request(app, "GET", url, 200), expected);
});

test("S-08: restart preserves the issue, comment and exact user directory", async (t) => {
  const { app, dbPath } = await context(t);
  t.mock.timers.enable({ apis: ["Date"], now: instant });
  const created = await createIssue(app, {
    title: "Persist this issue",
    description: "  Keep these spaces  ",
    priority: "high",
  });
  assert.equal(Date.parse(created.created_at), instant);
  const assigned = await patchAndRead(app, created, { assignee_id: 2 });
  await patchAndRead(app, assigned, { status: "IN_PROGRESS" });
  const expected: Issue = { ...created, assignee_id: 2, status: "IN_PROGRESS" };

  t.mock.timers.setTime(instant + 1000);
  const comment = await addComment(app, created.id, 1, "Зберегти обговорення");
  assert.equal(Date.parse(comment.created_at), instant + 1000);
  const url = `/issues/${created.id}/comments`;
  await readIssue(app, expected);
  assert.deepEqual(await request(app, "GET", url, 200), [comment]);

  await app.close();
  const restarted = await createApp(dbPath);
  try {
    await restarted.ready();
    await readIssue(restarted, expected);
    assert.deepEqual(await request(restarted, "GET", url, 200), [comment]);
    assert.deepEqual(await request(restarted, "GET", "/users", 200), [
      { id: 1, name: "Agent A" },
      { id: 2, name: "Agent B" },
    ]);
  } finally {
    await restarted.close();
  }
});
