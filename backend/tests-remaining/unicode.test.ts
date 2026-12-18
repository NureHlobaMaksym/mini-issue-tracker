import assert from "node:assert/strict";
import test from "node:test";
import { fixture, patchIssue } from "../tests-acceptance/fixture.js";
import type { Issue } from "../src/modules/issues/interfaces/issue.interface.js";

test("P10 | code points, no normalization, UTF-8 round trip after SQLite restart", async (t) => {
  const { owner, p, restart, comment } = await fixture(t);
  const scope = p + "/issues";
  const prefix = "Їжак, п'ять, п’ять, пʼять, я\u0301, 𐍈, 👩‍💻, ";
  const exact = (n: number) => prefix + "😀".repeat(n - [...prefix].length);
  const description = " " + exact(1998) + " ";
  const text = " " + exact(998) + " ";
  const title = "😀".repeat(120);
  const short = "ї😀ґ";
  for (const [body, field] of [
    [{ title: "  😀ї " }, "title"],
    [{ title: title + "а" }, "title"],
    [{ title: short, description: description + "а" }, "description"],
  ] as const) {
    await owner.reject(
      ["POST", scope, body],
      422,
      "validation_error",
      "body." + field,
    );
  }
  assert.deepEqual(await owner.get(scope), []);
  const { data: issue } = await owner.request<Issue>("POST", scope, 201, {
    title: "  " + title + " ",
    description,
  });
  assert.equal(issue.title, title);
  assert.equal(issue.description, description);
  const path = "/issues/" + issue.id;
  assert.deepEqual(await owner.get(path), issue);
  const min = await patchIssue(owner, issue, { title: short });
  const edited = await patchIssue(owner, min, { title: exact(120) });
  for (const field of ["title", "description"] as const) {
    await owner.reject(
      ["PATCH", path, { [field]: edited[field] + "😀" }],
      422,
      "validation_error",
      "body." + field,
    );
    assert.deepEqual(await owner.get(path), edited);
  }
  const note = await comment(owner, issue.id, text);
  await owner.reject(
    ["POST", path + "/comments", { author_id: owner.id, text: text + "😀" }],
    422,
    "validation_error",
    "body.text",
  );
  assert.deepEqual(await owner.get(path + "/comments"), [note]);
  await restart();
  assert.deepEqual(await owner.get(path), edited);
  assert.deepEqual(await owner.get(path + "/comments"), [note]);
  const page = await owner.get(
    scope + "/page?search=" + encodeURIComponent("ЇЖАК"),
  );
  assert.deepEqual(page, { items: [edited], total: 1 });
  t.diagnostic(
    "Title 2/3/120/121, description 2000/2001, comment 1000/1001. Full GET and restart preserved apostrophes, combining marks, emoji and edge spaces.",
  );
});
