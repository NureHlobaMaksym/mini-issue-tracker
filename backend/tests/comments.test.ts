import { test } from "node:test";
import assert from "node:assert/strict";
import { context } from "./context.js";
import { DatabaseService } from "../src/database/database.service.js";
import { CommentEntity } from "../src/modules/comments/comment.entity.js";
test("valid comments preserve text, order, strict author and length", async (t) => {
  const { app, create } = await context(t);
  const { id } = await create();
  const url = `/issues/${id}/comments`;
  const empty = await app.inject(url);
  assert.equal(empty.statusCode, 200);
  assert.deepEqual(empty.json(), []);
  const comments: CommentEntity[] = [];
  for (const text of [
    "  Текст  ",
    "😀".repeat(1000),
    " " + "😀".repeat(998) + " ",
  ]) {
    const r = await app.inject({
      method: "POST",
      url,
      payload: { author_id: 1, text },
    });
    assert.equal(r.statusCode, 201);
    assert.equal(r.json().text, text);
    comments.push(r.json());
  }
  for (const payload of [
    { author_id: 1, text: " \n\t " },
    { author_id: 1, text: "a".repeat(1001) },
    { author_id: 1, text: " " + "😀".repeat(999) + " " },
    { author_id: 3, text: "Текст" },
    { author_id: true, text: "Текст" },
  ])
    assert.equal(
      (await app.inject({ method: "POST", url, payload })).statusCode,
      422,
    );
  assert.deepEqual((await app.inject(url)).json(), comments);
  const page = (await app.inject(`${url}/page?limit=1&offset=1`)).json();
  assert.equal(page.total, comments.length);
  assert.deepEqual(page.items, [comments[1]]);
});
test("missing issue, CLOSED allows comments", async (t) => {
  const { app, create } = await context(t);
  const { id } = await create();
  for (const method of ["POST", "GET"] as const)
    assert.equal(
      (
        await app.inject({
          method,
          url: "/issues/999/comments",
          ...(method === "POST"
            ? { payload: { author_id: 1, text: "Коментар" } }
            : {}),
        })
      ).statusCode,
      404,
    );
  await app.inject({
    method: "PATCH",
    url: `/issues/${id}/status`,
    payload: { status: "CLOSED" },
  });
  const posted = await app.inject({
    method: "POST",
    url: `/issues/${id}/comments`,
    payload: { author_id: 2, text: "Коментар після закриття" },
  });
  assert.equal(posted.statusCode, 201);
  assert.equal(posted.json().author_id, 2);
  assert.equal(posted.json().text, "Коментар після закриття");
  assert.match(posted.json().created_at, /Z$/);
  const list = await app.inject(`/issues/${id}/comments`);
  assert.equal(list.statusCode, 200);
  assert.deepEqual(list.json(), [posted.json()]);
});

test("equal comment timestamps preserve id order and exact whitespace", async (t) => {
  const { app, create } = await context(t);
  const { id } = await create();
  const url = `/issues/${id}/comments`;
  const comments: CommentEntity[] = [];
  for (const [author_id, text] of [
    [1, "  Перший  "],
    [2, " Другий\nкоментар "],
  ] as const) {
    const response = await app.inject({
      method: "POST",
      url,
      payload: { author_id, text },
    });
    assert.equal(response.statusCode, 201);
    comments.push(response.json());
  }
  const timestamp = "2026-01-01T00:00:00.000Z";
  await app.nest.get(DatabaseService).run((manager) =>
    manager
      .getRepository(CommentEntity)
      .update(comments.map((comment) => comment.id).reverse(), {
        created_at: timestamp,
      }),
  );
  const expected = comments.map((comment) => ({
    ...comment,
    created_at: timestamp,
  }));
  const list = await app.inject(url);
  assert.equal(list.statusCode, 200);
  assert.deepEqual(list.json(), expected);
  for (let offset = 0; offset < expected.length; offset++) {
    const page = await app.inject(`${url}/page?limit=1&offset=${offset}`);
    assert.equal(page.statusCode, 200);
    assert.deepEqual(page.json(), {
      items: [expected[offset]],
      total: expected.length,
    });
  }
});
