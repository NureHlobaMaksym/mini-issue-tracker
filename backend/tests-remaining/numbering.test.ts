import assert from "node:assert/strict";
import test from "node:test";
import { fixture, type Actor } from "../tests-acceptance/fixture.js";
import type { Issue } from "../src/modules/issues/interfaces/issue.interface.js";

async function create(actor: Actor, project: string, title: string) {
  const { data } = await actor.request<Issue>(
    "POST",
    project + "/issues",
    201,
    { title },
  );
  assert.equal(data.title, title);
  assert.ok(Number.isSafeInteger(data.id) && data.id > 0);
  return data;
}

test("P8 | search #2 keeps the original issue after soft deletion, creation and restart", async (t) => {
  const { owner, p, restart } = await fixture(t);
  const a = await create(owner, p, "First");
  const b = await create(owner, p, "Second");
  const c = await create(owner, p, "Third");
  assert.deepEqual(
    [a, b, c].map((i) => i.display_number),
    [1, 2, 3],
  );
  const search = (number: number) =>
    owner.get<{ items: Issue[]; total: number }>(
      p + "/issues/page?search=%23" + number,
    );
  const check = async (label: string) => {
    const page = await search(2);
    t.diagnostic(
      label +
        " #2 expected id=" +
        b.id +
        ", actual ids=" +
        page.items.map((i) => i.id).join(","),
    );
    assert.deepEqual(page, { items: [b], total: 1 });
    for (const i of [b, c])
      assert.deepEqual(await owner.get("/issues/" + i.id), i);
  };
  await check("before");
  await owner.request("DELETE", "/issues/" + a.id, 200);
  await check("after DELETE");
  assert.deepEqual(await search(1), { items: [], total: 0 });
  const d = await create(owner, p, "Fourth");
  assert.equal(d.display_number, 4);
  assert.deepEqual(await owner.get(p + "/issues"), [b, c, d]);
  await restart();
  await check("after restart");
  assert.deepEqual(await owner.get(p + "/issues"), [b, c, d]);
});

test("P8 | two projects, two sessions, repeated concurrent POST and restart", async (t) => {
  const { owner, p, joinProject, restart } = await fixture(t);
  const member = await joinProject();
  const second = await owner.request<{ id: number }>("POST", "/projects", 201, {
    name: "Separate",
  });
  const q = "/projects/" + second.data.id;
  const paths = [p, q];
  const saved = new Map<string, Issue[]>();
  for (const path of paths) {
    const item = await create(owner, path, "Initial");
    assert.equal(item.display_number, 1);
    saved.set(path, [item]);
  }
  for (let round = 0; round < 5; round++) {
    // All requests in a burst start without waiting for any earlier response.
    const writes = Array.from({ length: 16 }, async (_, i) => {
      const path = i % 2 ? p : q;
      const actor = i % 4 === 1 ? member : owner;
      const item = await create(actor, path, "Batch " + round + " item " + i);
      saved.get(path)!.push(item);
    });
    await Promise.all(writes);
    const all = [...saved.values()].flat();
    assert.equal(new Set(all.map((i) => i.id)).size, all.length);
    for (const [path, issues] of saved) {
      const expected = issues.toSorted(
        (a, b) => a.display_number - b.display_number,
      );
      assert.deepEqual(
        expected.map((i) => i.display_number),
        expected.map((_, n) => n + 1),
      );
      const rows = await owner.get<Issue[]>(path + "/issues");
      assert.deepEqual(
        rows.toSorted((a, b) => a.display_number - b.display_number),
        expected,
      );
    }
    t.diagnostic(
      "Batch " +
        (round + 1) +
        ": " +
        all.length +
        " unique IDs. Both projects verified.",
    );
  }
  await restart();
  for (const [path, items] of saved) {
    const rows = await owner.get<Issue[]>(path + "/issues");
    assert.deepEqual(
      rows.toSorted((a, b) => a.id - b.id),
      items.toSorted((a, b) => a.id - b.id),
    );
  }
  assert.deepEqual(
    await member.get(p + "/issues"),
    await owner.get(p + "/issues"),
  );
});
