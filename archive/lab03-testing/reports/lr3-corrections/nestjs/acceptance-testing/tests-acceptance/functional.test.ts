import assert from "node:assert/strict";
import test from "node:test";
import { fixture, patchIssue, type Operation } from "./fixture.js";

test("F1 AC-03-07 | OPEN, priority alone, full PATCH and GET twice", async (t) => {
  const { owner, createIssue } = await fixture(t);
  const { initial } = await createIssue(owner.id);
  for (const priority of ["high", "low"] as const) {
    // Both oracles use the verified original, never the first PATCH response.
    await patchIssue(owner, initial, { priority });
  }
  t.diagnostic(
    "medium -> high -> low. HTTP 200 on both PATCH and GET. All seven other fields preserved.",
  );
});

test("F2 OPEN | assign, reassign, preserve on rename, reject non-member, clear", async (t) => {
  const { owner, register, joinProject, createIssue } = await fixture(t);
  const member = await joinProject();
  const outsider = await register("Outsider");
  const { initial, path } = await createIssue();
  const assigned = await patchIssue(owner, initial, { assignee_id: owner.id });
  const changed = await patchIssue(owner, assigned, { assignee_id: member.id });
  const renamed = await patchIssue(member, changed, { title: "Змінена назва" });
  await owner.reject(
    ["PATCH", path, { title: "Не записувати", assignee_id: outsider.id }],
    422,
    "validation_error",
    "body.assignee_id",
  );
  assert.deepEqual(await owner.get(path), renamed);
  await patchIssue(owner, renamed, { assignee_id: null });
});

test("F3 CLOSED | editable, reassignable, commentable, terminal", async (t) => {
  const { owner, joinProject, createIssue, comment } = await fixture(t);
  const member = await joinProject();
  const { initial, path } = await createIssue(owner.id);
  const closed = await patchIssue(owner, initial, { status: "CLOSED" });
  const note = await comment(member, initial.id, "Коментар після закриття");
  const edited = await patchIssue(member, closed, {
    title: "Уточнення",
    description: "Закрито",
    priority: "low",
  });
  const changed = await patchIssue(owner, edited, { assignee_id: member.id });
  const cleared = await patchIssue(member, changed, { assignee_id: null });
  await patchIssue(owner, cleared, { status: "CLOSED" });
  for (const status of ["OPEN", "IN_PROGRESS"]) {
    await member.reject(
      ["PATCH", path + "/status", { status }],
      409,
      "state_conflict",
    );
    assert.deepEqual(await owner.get(path), cleared);
    assert.deepEqual(await owner.get(path + "/comments"), [note]);
  }
  t.diagnostic(
    "CLOSED owner -> member -> null saved. Repeat 200, both exit attempts 409. Issue and comment unchanged.",
  );
});

test("F4 T13 AC-07-03 | baseline BEFORE mixed PATCH, immediate read and SQLite restart", async (t) => {
  const { owner, joinProject, createIssue, comment, restart, p } =
    await fixture(t);
  const member = await joinProject();
  const { initial, path } = await createIssue();
  const assigned = await patchIssue(owner, initial, { assignee_id: member.id });
  const expected = await patchIssue(owner, assigned, { status: "IN_PROGRESS" });
  const note = await comment(owner, initial.id, "Збережений коментар");
  const read = async () => ({
    issue: await owner.get(path),
    comments: await owner.get(path + "/comments"),
    users: await owner.get(p + "/users"),
  });
  const before = await read();
  assert.deepEqual(before, {
    issue: expected,
    comments: [note],
    users: [owner, member].map(({ id, name }) => ({ id, name })),
  });
  await owner.reject(
    ["PATCH", path, { title: "Нова назва", priority: "urgent" }],
    422,
    "validation_error",
    "body.priority",
  );
  assert.deepEqual(await read(), before, "immediately after rejected PATCH");
  await restart();
  assert.deepEqual(
    await read(),
    before,
    "after closing Nest and reopening the same SQLite file",
  );
  t.diagnostic(
    "422 validation_error body.priority. Full issue, comments and project users equal before, after and after restart.",
  );
});

test("F5 AC-02-03/05 | issue path ID on seven routes, errors and state", async (t) => {
  const { owner, createIssue, p } = await fixture(t);
  const note = { author_id: owner.id, text: "Тест ID" };
  function routes(id: string): Operation[] {
    const path = "/issues/" + id;
    return [
      ["GET", path],
      ["PATCH", path, { priority: "high" }],
      ["PATCH", path + "/status", { status: "IN_PROGRESS" }],
      ["GET", path + "/comments"],
      ["GET", path + "/comments/page"],
      ["POST", path + "/comments", note],
      ["DELETE", path],
    ];
  }
  for (const request of routes("1")) {
    await owner.reject(request, 404, "issue_not_found");
  }
  const { initial, path } = await createIssue();
  assert.equal(initial.id, 1, "first issue in fresh database");
  assert.deepEqual(await owner.get("/issues/01"), initial);
  for (const request of routes("9007199254740991")) {
    await owner.reject(request, 404, "issue_not_found");
  }
  for (const id of [
    "0",
    "-1",
    "1.5",
    "abc",
    "+1",
    "1e0",
    "%201",
    "9007199254740992",
  ]) {
    for (const request of routes(id)) {
      await owner.reject(request, 422, "validation_error", "path.id");
    }
    assert.deepEqual(await owner.get(path), initial);
    assert.deepEqual(await owner.get(path + "/comments"), []);
  }
  assert.deepEqual(await owner.get(p + "/issues"), [initial]);
  const alias = "/issues/01";
  const updated = { ...initial, priority: "high" };
  assert.deepEqual(
    (await owner.request("PATCH", alias, 200, { priority: "high" })).data,
    updated,
  );
  assert.deepEqual(await owner.get(path), updated);
  const active = { ...updated, status: "IN_PROGRESS" };
  assert.deepEqual(
    (
      await owner.request("PATCH", alias + "/status", 200, {
        status: "IN_PROGRESS",
      })
    ).data,
    active,
  );
  assert.deepEqual(await owner.get(path), active);
  const { data: posted } = await owner.request<{ issue_id: number }>(
    "POST",
    alias + "/comments",
    201,
    note,
  );
  assert.equal(posted.issue_id, initial.id);
  assert.deepEqual(await owner.get(alias + "/comments"), [posted]);
  assert.deepEqual(await owner.get(alias + "/comments/page"), {
    items: [posted],
    total: 1,
  });
  assert.deepEqual((await owner.request("DELETE", alias, 200)).data, {
    ok: true,
  });
  await owner.reject(["GET", path], 404, "issue_not_found");
  t.diagnostic(
    "7 routes. Missing 1 and 9007199254740991 -> 404. Eight invalid forms incl. 9007199254740992 -> 422 path.id. Existing 1 and 01 resolved.",
  );
});
