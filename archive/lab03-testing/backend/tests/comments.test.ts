import { test } from "node:test";
import assert from "node:assert/strict";
import { context } from "./context.js";
test("T11: valid comments preserve text, order, strict author and length", async (t) => {
  const { app, create } = await context(t);
  const { id } = await create();
  const url = `/issues/${id}/comments`;
  assert.deepEqual((await app.inject(url)).json(), []);
  const comments = [];
  for (const text of ["  Текст  ", "😀".repeat(1000)]) {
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
    { author_id: 3, text: "Текст" },
    { author_id: true, text: "Текст" },
  ])
    assert.equal(
      (await app.inject({ method: "POST", url, payload })).statusCode,
      422,
    );
  assert.deepEqual((await app.inject(url)).json(), comments);
  const page = (await app.inject(`${url}/page?limit=1&offset=1`)).json();
  assert.equal(page.total, 2);
  assert.deepEqual(page.items, [comments[1]]);
});
test("T12: missing issue, CLOSED allows comments", async (t) => {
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
  assert.equal(
    (
      await app.inject({
        method: "POST",
        url: `/issues/${id}/comments`,
        payload: { author_id: 2, text: "Коментар після закриття" },
      })
    ).statusCode,
    201,
  );
});
