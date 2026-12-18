import assert from "node:assert/strict";
import { test } from "node:test";
import type { Page } from "playwright-core";
import type { Issue } from "../src/interfaces/issue.interface";
import { edit, form, openIssue, workspace } from "./workspace";

function patches(page: Page) {
  const bodies: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "PATCH") bodies.push(request.postData() ?? "");
  });
  return bodies;
}

const save = (page: Page) =>
  page.locator('.issue-form button[type="submit"]').click();

test("P1: creation stays a POST, then assign, reassign and unassign", async (t) => {
  const { client, submit, get } = await workspace(t);
  const page = await client();
  const writes = patches(page);
  await page.locator(".page-heading button").click();
  const fields = form(page);
  const input = {
    title: "New issue",
    description: "Details",
    priority: "low",
  } as const;
  await fields.title.fill(input.title);
  await fields.description.fill(input.description);
  await fields.priority.selectOption(input.priority);
  assert.equal(await fields.assignee.count(), 0);
  const created = await submit(page, "Create");
  assert.deepEqual(created.body, input);
  assert.deepEqual(writes, []);
  const { id, created_at } = created.result;
  assert.ok(Number.isSafeInteger(id) && id > 0);
  assert.equal(new Date(created_at).toISOString(), created_at);
  let expected: Issue = {
    ...input,
    id,
    created_at,
    status: "OPEN",
    assignee_id: null,
  };
  assert.deepEqual(created.result, expected);
  assert.deepEqual(await get(id), expected);

  for (const assignee_id of [1, 2, null]) {
    const draft = await edit(page, expected);
    await draft.assignee.selectOption(String(assignee_id ?? ""));
    const saved = await submit(page, "Assignee", id);
    expected = { ...expected, assignee_id };
    assert.deepEqual(saved.body, { assignee_id });
    assert.deepEqual(saved.result, expected);
    assert.deepEqual(await get(id), expected);
  }
  assert.equal(writes.length, 3);
  await edit(page, expected);
});

test("P1: individual edits preserve spaces, explicit empty description and other fields", async (t) => {
  const { client, seed, submit, get } = await workspace(t);
  let expected = await seed();
  const page = await client();
  let draft = await openIssue(page, expected);
  const steps = [
    { description: "  Keep spaces  " },
    { description: "" },
    { priority: "high" },
    { title: "Revised title" },
  ] as const;
  for (const change of steps) {
    if ("description" in change)
      await draft.description.fill(change.description);
    if ("priority" in change)
      await draft.priority.selectOption(change.priority);
    if ("title" in change) await draft.title.fill(`  ${change.title}  `);
    const saved = await submit(page, "Single", expected.id);
    expected = { ...expected, ...change };
    assert.deepEqual(saved.body, change);
    assert.deepEqual(saved.result, expected);
    assert.deepEqual(await get(expected.id), expected);
    draft = await edit(page, expected);
  }
});

test("P1: no-op, reverted changes, validation and cancellation send no PATCH", async (t) => {
  const { client, seed, get, submit } = await workspace(t);
  const original = await seed();
  const page = await client();
  const writes = patches(page);
  await openIssue(page, original);
  await save(page);
  await page.locator(".detail-title").waitFor();
  const draft = await edit(page, original);
  await draft.priority.selectOption("high");
  await draft.priority.selectOption(original.priority);
  await draft.title.fill(`  ${original.title}  `);
  await save(page);
  await page.locator(".detail-title").waitFor();
  await edit(page, original);
  const error = page.locator(".issue-form [role=alert]");
  for (const title of ["  ab ", "x".repeat(121)]) {
    await draft.title.fill(title);
    await save(page);
    assert.match(await error.innerText(), /3 до 120/);
  }
  await draft.title.fill(original.title);
  await draft.description.fill("y".repeat(2001));
  await save(page);
  assert.match(await error.innerText(), /2000/);
  await page.getByRole("button", { name: "Скасувати" }).click();
  await edit(page, original);
  assert.deepEqual(await get(original.id), original);
  assert.deepEqual(writes, []);
  t.diagnostic(
    "PATCH count after two no-ops, three rejected drafts and cancellation: 0",
  );
  await draft.priority.selectOption("low");
  const saved = await submit(page, "After cancel", original.id);
  assert.deepEqual(saved.body, { priority: "low" });
  assert.deepEqual(saved.result, { ...original, priority: "low" });
  assert.deepEqual(await get(original.id), { ...original, priority: "low" });
});

test("P1: closing an unfinished draft cannot leak changes into another issue", async (t) => {
  const { client, seed, submit, get } = await workspace(t);
  const first = await seed("First issue");
  const second = await seed("Second issue");
  const page = await client();
  const writes = patches(page);
  const one = await openIssue(page, first);
  await one.title.fill("Abandoned");
  await one.assignee.selectOption("");
  await page.getByRole("button", { name: "Закрити панель" }).click();
  await page.getByRole("dialog").waitFor({ state: "detached" });
  const two = await openIssue(page, second);
  await two.description.fill("Only second");
  const saved = await submit(page, "Second", second.id);
  assert.equal(writes.length, 1);
  assert.deepEqual(saved.body, { description: "Only second" });
  const expected = { ...second, description: "Only second" };
  assert.deepEqual(saved.result, expected);
  assert.deepEqual(await get(second.id), expected);
  assert.deepEqual(await get(first.id), first);
});

test("P1: closing the issue during editing still gives 409 and retains the draft", async (t) => {
  const { client, seed, get } = await workspace(t);
  const original = await seed();
  const page = await client();
  const draft = await openIssue(page, original);
  const path = new URL(`/api/issues/${original.id}`, page.url());
  const closed = await page.request.patch(path.href + "/status", {
    data: { status: "CLOSED" },
  });
  assert.equal(closed.status(), 200);
  const expected = { ...original, status: "CLOSED" };
  assert.deepEqual(await closed.json(), expected);
  await draft.title.fill("Try saving");
  const [response] = await Promise.all([
    page.waitForResponse(
      (r) => r.url() === path.href && r.request().method() === "PATCH",
    ),
    save(page),
  ]);
  t.diagnostic(
    `PATCH ${path.pathname} ${response.request().postData()} → ${response.status()} ${await response.text()}`,
  );
  assert.equal(response.status(), 409);
  assert.deepEqual(response.request().postDataJSON(), { title: "Try saving" });
  assert.equal((await response.json()).error.code, "state_conflict");
  await page.locator(".issue-form [role=alert]").waitFor();
  assert.equal(await draft.title.inputValue(), "Try saving");
  assert.deepEqual(await get(original.id), expected);
});
