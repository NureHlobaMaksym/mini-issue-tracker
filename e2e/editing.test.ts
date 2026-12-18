import assert from "node:assert/strict";
import { test } from "node:test";
import { assertLocal, edit, openIssue, setup, type Issue } from "./fixture.ts";

test("P1: cancel, no changes, both fields and clearing the description", async (t) => {
  const { a, b, before, read, submit } = await setup(t);
  await openIssue(a, before);
  const patches: string[] = [];
  a.on("request", (r) => {
    if (
      r.method() === "PATCH" &&
      new URL(r.url()).pathname === "/api/issues/" + before.id
    )
      patches.push(r.postData() ?? "");
  });

  const draft = await edit(a, before);
  await draft.description.fill("Discard this");
  await a.getByRole("button", { name: "Скасувати" }).click();
  await assertLocal(a, before);

  const save = a.locator('.issue-form button[type="submit"]');
  await edit(a, before);
  await save.click();
  await assertLocal(a, before);
  await edit(a, before);
  await draft.title.fill("  " + before.title + "  ");
  await draft.description.fill("Changed then reverted");
  await draft.description.fill(before.description);
  await save.click();
  await assertLocal(a, before);
  assert.deepEqual(await read(b, before.id), before);
  assert.deepEqual(patches, []);
  t.diagnostic("PATCH requests after cancel, unmodified and reverted forms: 0");

  let expected = before;
  for (const change of [
    { title: "Two edits", description: "  Keep spaces  " },
    { description: "" },
    { title: "New title" },
    { description: "New description" },
  ]) {
    const form = await edit(a, expected);
    if (change.title !== undefined) await form.title.fill(change.title);
    if (change.description !== undefined)
      await form.description.fill(change.description);
    const saved = await submit(a, before.id);
    expected = { ...expected, ...change };
    assert.deepEqual(saved.body, change);
    assert.deepEqual(saved.result, expected);
    assert.deepEqual(await read(b, before.id), expected);
    await assertLocal(a, expected);
  }
  assert.equal(patches.length, 4);
  await edit(a, expected);
});

test("P1: reopening IN_PROGRESS, CLOSED editing and separate assignee/priority updates", async (t) => {
  const { a, b, member, before, read, submit, api } = await setup(t);
  let expected: Issue = before;
  const path = "/issues/" + before.id;
  for (const status of ["IN_PROGRESS", "OPEN", "CLOSED"] as const) {
    const result = await api(a, "PATCH", path + "/status", 200, { status });
    t.diagnostic("Requested status " + status);
    expected = { ...expected, status };
    assert.deepEqual(result, expected);
    assert.deepEqual(await read(b, before.id), expected);
  }
  await a.reload();
  await openIssue(a, expected);
  const draft = await edit(a, expected);
  const change = { title: "Updated while closed" };
  await draft.title.fill(change.title);
  const saved = await submit(a, before.id);
  expected = { ...expected, ...change };
  assert.deepEqual(saved.body, change);
  assert.deepEqual(saved.result, expected);
  assert.deepEqual(await read(b, before.id), expected);
  await assertLocal(a, expected);

  for (const [label, option, update] of [
    ["Виконавець заявки", "Synthetic B", { assignee_id: member }],
    ["Пріоритет заявки", "Високий", { priority: "high" }],
  ] as const) {
    await a.getByRole("combobox", { name: label }).click();
    const [response] = await Promise.all([
      a.waitForResponse(
        (r) =>
          r.request().method() === "PATCH" &&
          new URL(r.url()).pathname === "/api" + path,
      ),
      a.getByRole("option").filter({ hasText: option }).click(),
    ]);
    expected = { ...expected, ...update };
    t.diagnostic(
      `A PATCH /api${path} ${response.request().postData()} → ${response.status()}`,
    );
    assert.equal(response.status(), 200);
    assert.deepEqual(response.request().postDataJSON(), update);
    assert.deepEqual(await response.json(), expected);
    assert.deepEqual(await read(b, before.id), expected);
  }
  const last = await edit(a, expected);
  await last.description.fill("Still closed");
  const result = await submit(a, before.id);
  expected = { ...expected, description: "Still closed" };
  assert.deepEqual(result.body, { description: expected.description });
  assert.deepEqual(result.result, expected);
  assert.deepEqual(await read(b, before.id), expected);
  await assertLocal(a, expected);
});
