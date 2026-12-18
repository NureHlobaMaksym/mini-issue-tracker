import assert from "node:assert/strict";
import { test } from "node:test";
import type { Issue } from "../src/modules/issues/interfaces/issue.interface.js";
import { context } from "../tests/context.js";

// Keep every other input valid so a rejected body cannot explain a 422.
const routes = [
  { method: "GET", suffix: "" },
  { method: "PATCH", suffix: "", payload: { title: "Updated title" } },
  { method: "PATCH", suffix: "/status", payload: { status: "IN_PROGRESS" } },
  { method: "GET", suffix: "/comments" },
  {
    method: "POST",
    suffix: "/comments",
    payload: { author_id: 1, text: "OK" },
  },
  { method: "GET", suffix: "/comments/page" },
] as const;

const rejected = [
  ["1", 404], // Before creation, even the smallest valid ID is absent.
  ["9007199254740991", 404],
  ["9007199254740992", 422],
  ["0", 422],
  ["-1", 422],
  ["1.5", 422],
  ["abc", 422],
  ["1e0", 422],
  ["+1", 422],
] as const;

for (const { suffix, ...request } of routes) {
  test(`AC-02-05: issue ID in ${request.method} /issues/{id}${suffix}`, async (t) => {
    const { app } = await context(t);
    const send = (id: string) =>
      app.inject({ ...request, url: `/issues/${id}${suffix}` });

    for (const [id, status] of rejected) {
      const response = await send(id);
      t.diagnostic(`id=${id}: ${response.statusCode} ${response.body}`);
      assert.equal(response.statusCode, status, `id=${id}`);
      assert.match(
        response.headers["content-type"] ?? "",
        /^application\/json\b/,
      );
      const body = response.json<{ error: { message: string } }>();
      const message = body.error.message;
      assert.match(message, /\S/);
      assert.deepEqual(body, {
        error:
          status === 404
            ? { code: "issue_not_found", message }
            : { code: "validation_error", message, field: "path.id" },
      });
    }

    const post = await app.inject({
      method: "POST",
      url: "/issues",
      payload: { title: "Valid issue" },
    });
    assert.equal(post.statusCode, 201);
    const issue = post.json<Issue>();
    assert.ok(Number.isSafeInteger(issue.id) && issue.id >= 1);
    const response = await send(String(issue.id));
    t.diagnostic(
      `created id=${issue.id}: ${response.statusCode} ${response.body}`,
    );
    assert.equal(response.statusCode, request.method === "POST" ? 201 : 200);
    if (request.method === "GET" && suffix === "") {
      assert.deepEqual(response.json(), issue);
      const padded = await send(`0${issue.id}`);
      assert.equal(padded.statusCode, 200);
      assert.deepEqual(padded.json(), issue);
    }
  });
}
