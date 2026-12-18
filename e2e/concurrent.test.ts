import assert from "node:assert/strict";
import { test } from "node:test";
import { assertLocal, edit, openIssue, setup } from "./fixture.ts";

test("P1 NestJS: the owner's title and the invited member's description both persist", async (t) => {
  const { a, b, before, pid, read, submit } = await setup(t);
  await openIssue(a, before);
  const draftA = await edit(a, before);

  await b.goto("/?project=" + pid);
  await openIssue(b, before);
  const draftB = await edit(b, before);
  const byB = { description: "Description from B" };
  await draftB.description.fill(byB.description);
  const savedB = await submit(b, before.id);
  const afterB = { ...before, ...byB };
  assert.deepEqual(savedB.result, afterB);
  assert.deepEqual(await read(b, before.id), afterB);
  await assertLocal(b, afterB);

  assert.equal(await draftA.description.inputValue(), before.description);
  const byA = { title: "Title from A" };
  await draftA.title.fill(byA.title);
  const savedA = await submit(a, before.id);
  const expected = { ...afterB, ...byA };
  t.diagnostic("Expected after A " + JSON.stringify(expected));
  const stored = await read(a, before.id);
  // First assert persistence to distinguish lost data from an overbroad payload alone.
  assert.deepEqual(stored, expected);
  assert.deepEqual(savedA.result, expected);
  assert.deepEqual(savedA.body, byA);
  assert.deepEqual(savedB.body, byB);
  assert.deepEqual(await read(b, before.id), expected);
  await assertLocal(a, expected);
  await edit(a, expected);
});
