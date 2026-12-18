import assert from "node:assert/strict";
import { test } from "node:test";
import type { Issue } from "../src/modules/issues/interfaces/issue.interface.js";
import { context } from "../tests/context.js";

test("AC-03-07: priority-only PATCH persists medium -> high -> low", async (t) => {
  const { app } = await context(t);
  const input = {
    title: "Keep the title",
    description: "  Preserve these spaces  ",
    priority: "medium",
  } as const;
  const post = await app.inject({
    method: "POST",
    url: "/issues",
    payload: input,
  });
  assert.equal(post.statusCode, 201);
  const { id, created_at } = post.json<Issue>();
  assert.ok(Number.isSafeInteger(id) && id > 0);
  assert.equal(new Date(created_at).toISOString(), created_at);

  const url = `/issues/${id}`;
  const assignment = await app.inject({
    method: "PATCH",
    url,
    payload: { assignee_id: 2 },
  });
  assert.equal(assignment.statusCode, 200);
  const before = await app.inject(url);
  assert.equal(before.statusCode, 200);
  const original: Issue = {
    ...input,
    id,
    created_at,
    status: "OPEN",
    assignee_id: 2,
  };
  assert.deepEqual(before.json(), original);
  t.diagnostic(`GET ${url} before: ${before.body}`);

  for (const priority of ["high", "low"] as const) {
    const expected = { ...original, priority };
    const patch = await app.inject({
      method: "PATCH",
      url,
      payload: { priority },
    });
    t.diagnostic(
      `PATCH ${url} priority=${priority}: ${patch.statusCode} ${patch.body}`,
    );
    assert.equal(patch.statusCode, 200);
    assert.deepEqual(patch.json(), expected);

    const get = await app.inject(url);
    t.diagnostic(`GET ${url}: ${get.statusCode} ${get.body}`);
    assert.equal(get.statusCode, 200);
    const stored = get.json<Issue>();
    assert.equal(stored.priority, priority);
    assert.deepEqual(stored, expected);
  }
});
