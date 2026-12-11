import { test } from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import { context } from "./context.js";
import { DatabaseService } from "../src/database/database.service.js";
import { IssueEntity } from "../src/modules/issues/issue.entity.js";
test("minimal creation trims title and sets defaults", async (t) => {
  const { app } = await context(t);
  const r = await app.inject({
    method: "POST",
    url: "/issues",
    payload: { title: "  Помилка входу  " },
  });
  assert.equal(r.statusCode, 201);
  assert.deepEqual(r.json(), {
    id: 1,
    display_number: 1,
    title: "Помилка входу",
    description: "",
    priority: "medium",
    status: "OPEN",
    assignee_id: null,
    created_at: r.json().created_at,
  });
  assert.match(r.json().created_at, /Z$/);
});
for (const [length, status] of [
  [2, 422],
  [3, 201],
  [120, 201],
  [121, 422],
])
  test(`Unicode title boundary ${length}`, async (t) => {
    const { app } = await context(t);
    const r = await app.inject({
      method: "POST",
      url: "/issues",
      payload: { title: `  ${"😀".repeat(length!)}  ` },
    });
    assert.equal(r.statusCode, status);
    const list = await app.inject("/issues");
    assert.equal(list.statusCode, 200);
    if (status === 201) {
      assert.equal(r.json().title, "😀".repeat(length!));
      assert.deepEqual(list.json(), [r.json()]);
    } else {
      assert.deepEqual(list.json(), []);
    }
  });
test("list and details, missing and invalid IDs", async (t) => {
  const { app, create } = await context(t);
  const a = await create();
  const b = await create({ title: "Друга заявка" });
  assert.deepEqual((await app.inject("/issues")).json(), [a, b]);
  assert.deepEqual((await app.inject(`/issues/${a.id}`)).json(), a);
  assert.equal((await app.inject("/issues/999")).statusCode, 404);
  for (const id of ["0", "-1", "abc", "1.5", "9007199254740992"])
    assert.equal((await app.inject(`/issues/${id}`)).statusCode, 422);
});
test("separate filters, AND, empty and invalid query", async (t) => {
  const { app, create } = await context(t);
  const a = await create({ title: "Перша заявка", priority: "high" });
  const b = await create({ title: "Друга заявка", priority: "low" });
  const c = await create({ title: "Третя заявка", priority: "high" });
  await app.inject({
    method: "PATCH",
    url: `/issues/${c.id}/status`,
    payload: { status: "CLOSED" },
  });
  assert.deepEqual((await app.inject("/issues?status=OPEN")).json(), [a, b]);
  assert.deepEqual((await app.inject("/issues?priority=high")).json(), [
    a,
    { ...c, status: "CLOSED" },
  ]);
  assert.deepEqual(
    (await app.inject("/issues?status=OPEN&priority=high")).json(),
    [a],
  );
  assert.deepEqual((await app.inject("/issues?status=IN_PROGRESS")).json(), []);
  const empty = await app.inject("/issues?status=CLOSED&priority=low");
  assert.equal(empty.statusCode, 200);
  assert.deepEqual(empty.json(), []);
  for (const query of [
    "priority=urgent",
    "status=",
    "status=open",
    "status=OPEN&status=OPEN",
    "x=1",
    "priority=high&priority=low",
  ]) {
    const response = await app.inject(`/issues?${query}`);
    assert.equal(response.statusCode, 422);
    assert.ok(response.json().error.field);
  }
  assert.equal((await app.inject("/health?x=1")).statusCode, 422);
});
test("partial update, strict null and atomic validation", async (t) => {
  const { app, create } = await context(t);
  const issue = await create({
    title: "Початкова заявка",
    description: "Опис",
    priority: "high",
  });
  const updated = await app.inject({
    method: "PATCH",
    url: `/issues/${issue.id}`,
    payload: { title: "Нова назва" },
  });
  assert.deepEqual(updated.json(), { ...issue, title: "Нова назва" });
  for (const payload of [
    { title: null },
    { priority: null },
    { description: null },
    { title: "Коректна назва", priority: "urgent" },
    { assignee_id: "1" },
    { assignee_id: true },
  ]) {
    assert.equal(
      (
        await app.inject({
          method: "PATCH",
          url: `/issues/${issue.id}`,
          payload,
        })
      ).statusCode,
      422,
    );
    assert.deepEqual(
      (await app.inject(`/issues/${issue.id}`)).json(),
      updated.json(),
    );
  }
});
test("assign, reassign, preserve omission and unassign", async (t) => {
  const { app, create } = await context(t);
  const { id } = await create();
  for (const assignee of [1, 2])
    assert.equal(
      (
        await app.inject({
          method: "PATCH",
          url: `/issues/${id}`,
          payload: { assignee_id: assignee },
        })
      ).json().assignee_id,
      assignee,
    );
  assert.equal(
    (
      await app.inject({
        method: "PATCH",
        url: `/issues/${id}`,
        payload: { title: "Інша назва" },
      })
    ).json().assignee_id,
    2,
  );
  assert.equal(
    (
      await app.inject({
        method: "PATCH",
        url: `/issues/${id}`,
        payload: { assignee_id: 3 },
      })
    ).statusCode,
    422,
  );
  assert.equal((await app.inject(`/issues/${id}`)).json().assignee_id, 2);
  assert.equal(
    (
      await app.inject({
        method: "PATCH",
        url: `/issues/${id}`,
        payload: { assignee_id: null },
      })
    ).json().assignee_id,
    null,
  );
});
test("complete status matrix and CLOSED editing", async (t) => {
  const { app, create } = await context(t);
  for (const from of ["OPEN", "IN_PROGRESS", "CLOSED"])
    for (const to of ["OPEN", "IN_PROGRESS", "CLOSED"]) {
      const { id } = await create();
      if (from !== "OPEN")
        await app.inject({
          method: "PATCH",
          url: `/issues/${id}/status`,
          payload: { status: from },
        });
      const before = (await app.inject(`/issues/${id}`)).json();
      const response = await app.inject({
        method: "PATCH",
        url: `/issues/${id}/status`,
        payload: { status: to },
      });
      const allowed = from !== "CLOSED" || to === "CLOSED";
      assert.equal(response.statusCode, allowed ? 200 : 409);
      const stored = (await app.inject(`/issues/${id}`)).json();
      assert.equal(stored.status, allowed ? to : from);
      if (!allowed) assert.deepEqual(stored, before);
      if (from === to) assert.deepEqual(response.json(), before);
      if (from === "CLOSED")
        for (const payload of [
          { title: "Інша назва" },
          { assignee_id: null },
          { assignee_id: 1 },
        ])
          assert.equal(
            (
              await app.inject({
                method: "PATCH",
                url: `/issues/${id}`,
                payload,
              })
            ).statusCode,
            200,
          );
    }
});
test("file persistence, idempotent init and failed PATCH across restart", async (t) => {
  const { app, create, dbPath } = await context(t);
  const issue = await create();
  await app.inject({
    method: "PATCH",
    url: `/issues/${issue.id}`,
    payload: { assignee_id: 2 },
  });
  await app.inject({
    method: "PATCH",
    url: `/issues/${issue.id}/status`,
    payload: { status: "IN_PROGRESS" },
  });
  const comment = (
    await app.inject({
      method: "POST",
      url: `/issues/${issue.id}/comments`,
      payload: { author_id: 1, text: "Збережений коментар" },
    })
  ).json();
  await app.inject({
    method: "PATCH",
    url: `/issues/${issue.id}`,
    payload: { title: "Нова назва", priority: "urgent" },
  });
  const before = (await app.inject(`/issues/${issue.id}`)).json();
  await app.close();
  const restarted = await createApp(dbPath, { authenticate: false });
  try {
    assert.deepEqual(
      (await restarted.inject(`/issues/${issue.id}`)).json(),
      before,
    );
    assert.deepEqual(
      (await restarted.inject(`/issues/${issue.id}/comments`)).json(),
      [comment],
    );
    assert.equal((await restarted.inject("/users")).json().length, 2);
  } finally {
    await restarted.close();
  }
});
test("forbidden properties, invalid JSON and validation precedence", async (t) => {
  const { app, create } = await context(t);
  const issue = await create();
  for (const payload of [
    {},
    { unknown: true },
    { status: "CLOSED" },
    { id: 10 },
    { created_at: "x" },
  ]) {
    assert.equal(
      (
        await app.inject({
          method: "PATCH",
          url: `/issues/${issue.id}`,
          payload,
        })
      ).statusCode,
      422,
    );
    assert.equal(
      (await app.inject({ method: "PATCH", url: "/issues/999", payload }))
        .statusCode,
      422,
    );
  }
  for (const payload of [
    null,
    [],
    { title: "Name", status: "OPEN" },
    { title: "Name", assignee_id: "1" },
  ])
    assert.equal(
      (
        await app.inject({
          method: "POST",
          url: "/issues",
          payload: JSON.stringify(payload),
          headers: { "content-type": "application/json" },
        })
      ).statusCode,
      422,
    );
  assert.equal(
    (
      await app.inject({
        method: "POST",
        url: "/issues",
        payload: "{",
        headers: { "content-type": "application/json" },
      })
    ).statusCode,
    422,
  );
  assert.equal(
    (await app.inject({ method: "POST", url: "/issues" })).statusCode,
    422,
  );
  assert.deepEqual((await app.inject(`/issues/${issue.id}`)).json(), issue);
});
test("Client pages: stable offsets, totals and literal search", async (t) => {
  const { app, create } = await context(t);
  for (let i = 0; i < 23; i++) await create({ title: `Заявка ${i}` });
  const first = (await app.inject("/issues/page?limit=20&offset=0")).json();
  const second = (await app.inject("/issues/page?limit=20&offset=20")).json();
  assert.equal(first.total, 23);
  assert.equal(first.items.length, 20);
  assert.equal(second.items.length, 3);
  assert.equal(
    new Set([...first.items, ...second.items].map((i) => i.id)).size,
    23,
  );
  assert.equal((await app.inject("/issues/page?search=%25")).json().total, 0);
  const unicodeSearch = new URLSearchParams({ search: "зАяВкА" });
  assert.equal(
    (await app.inject(`/issues/page?${unicodeSearch}`)).json().total,
    23,
  );
  for (const query of ["limit=0", "offset=-1", "limit=101", "limit=1&limit=2"])
    assert.equal((await app.inject(`/issues/page?${query}`)).statusCode, 422);
});

test("creation validates description boundaries without storing rejected requests", async (t) => {
  const { app } = await context(t);
  const accepted = [];
  for (const description of ["", "😀".repeat(2000)]) {
    const response = await app.inject({
      method: "POST",
      url: "/issues",
      payload: { title: "Опис заявки", description },
    });
    assert.equal(response.statusCode, 201);
    assert.equal(response.json().description, description);
    accepted.push(response.json());
  }
  for (const description of ["a".repeat(2001), "😀".repeat(2001), null]) {
    const response = await app.inject({
      method: "POST",
      url: "/issues",
      payload: { title: "Невалідний опис", description },
    });
    assert.equal(response.statusCode, 422);
    assert.equal(response.json().error.field, "body.description");
    const list = await app.inject("/issues");
    assert.equal(list.statusCode, 200);
    assert.deepEqual(list.json(), accepted);
  }
});
test("equal issue timestamps preserve id order with separate and combined filters", async (t) => {
  const { app, create } = await context(t);
  const a = await create({ title: "Перша заявка", priority: "high" });
  const b = await create({ title: "Друга заявка", priority: "low" });
  const c = await create({ title: "Третя заявка", priority: "high" });
  const timestamp = "2026-01-01T00:00:00.000Z";
  await app.nest
    .get(DatabaseService)
    .run((manager) =>
      manager
        .getRepository(IssueEntity)
        .update([c.id, b.id, a.id], { created_at: timestamp }),
    );
  const expected = [a, b, c].map((issue) => ({
    ...issue,
    created_at: timestamp,
  }));
  for (const [url, items] of [
    ["/issues", expected],
    ["/issues?status=OPEN", expected],
    ["/issues?priority=high", [expected[0], expected[2]]],
    ["/issues?status=OPEN&priority=high", [expected[0], expected[2]]],
  ] as const) {
    const response = await app.inject(url);
    assert.equal(response.statusCode, 200);
    assert.deepEqual(response.json(), items);
  }
});
test("empty description clears only the description", async (t) => {
  const { app, create } = await context(t);
  const issue = await create({
    title: "Початкова назва",
    description: "Прибрати опис",
    priority: "high",
    assignee_id: 2,
  });
  const response = await app.inject({
    method: "PATCH",
    url: `/issues/${issue.id}`,
    payload: { description: "" },
  });
  assert.equal(response.statusCode, 200);
  const expected = { ...issue, description: "" };
  assert.deepEqual(response.json(), expected);
  assert.deepEqual((await app.inject(`/issues/${issue.id}`)).json(), expected);
});
test("invalid status bodies leave the entire issue unchanged", async (t) => {
  const { app, create } = await context(t);
  const issue = await create();
  for (const payload of [
    { status: "RESOLVED" },
    { status: "open" },
    { status: null },
    {},
    { status: "CLOSED", priority: "high" },
    null,
    [],
  ]) {
    const response = await app.inject({
      method: "PATCH",
      url: `/issues/${issue.id}/status`,
      headers: { "content-type": "application/json" },
      payload: JSON.stringify(payload),
    });
    assert.equal(response.statusCode, 422);
    const stored = await app.inject(`/issues/${issue.id}`);
    assert.equal(stored.statusCode, 200);
    assert.deepEqual(stored.json(), issue);
  }
});
test("invalid creation priority stores no issue across restart", async (t) => {
  const { app, create, dbPath } = await context(t);
  const existing = await create();
  const rejected = await app.inject({
    method: "POST",
    url: "/issues",
    payload: { title: "Не створювати", priority: "HIGH" },
  });
  assert.equal(rejected.statusCode, 422);
  assert.equal(rejected.json().error.field, "body.priority");
  assert.deepEqual((await app.inject("/issues")).json(), [existing]);
  await app.close();
  const restarted = await createApp(dbPath, { authenticate: false });
  try {
    const list = await restarted.inject("/issues");
    assert.equal(list.statusCode, 200);
    assert.deepEqual(list.json(), [existing]);
  } finally {
    await restarted.close();
  }
});
