import assert from "node:assert/strict";
import { test } from "node:test";
import { edit, openIssue, workspace } from "./workspace";

test("P1: A saves only the title and preserves B's three committed changes", async (t) => {
  const { client, seed, submit, get } = await workspace(t);
  const original = await seed();
  const a = await client();
  const b = await client();
  assert.notEqual(a.context(), b.context());
  const draftA = await openIssue(a, original);
  const draftB = await openIssue(b, original);

  const byB = {
    description: "Written by B",
    priority: "high",
    assignee_id: 2,
  } as const;
  await draftB.description.fill(byB.description);
  await draftB.priority.selectOption(byB.priority);
  await draftB.assignee.selectOption(String(byB.assignee_id));
  const savedB = await submit(b, "B", original.id);
  const afterB = { ...original, ...byB };
  assert.deepEqual(savedB.result, afterB);
  assert.deepEqual(await get(original.id), afterB);

  const byA = { title: "Renamed by A" };
  assert.equal(await draftA.description.inputValue(), original.description);
  await draftA.title.fill(byA.title);
  const savedA = await submit(a, "A", original.id);
  const expected = { ...afterB, ...byA };
  t.diagnostic(`Expected final issue: ${JSON.stringify(expected)}`);
  const stored = await get(original.id);

  // Check persistence first so a stale write fails on actual data loss.
  assert.deepEqual(stored, expected);
  assert.deepEqual(savedA.result, expected);
  assert.deepEqual(savedA.body, byA);
  assert.deepEqual(savedB.body, byB);
  assert.equal(await a.locator(".detail-title").innerText(), expected.title);
  assert.equal(
    await a.locator(".detail-description").innerText(),
    expected.description,
  );
  await a.getByRole("button", { name: expected.title, exact: true }).waitFor();
  await edit(a, expected);
});
