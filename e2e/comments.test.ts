import assert from "node:assert/strict";
import test from "node:test";
import type { Page } from "playwright-core";
import { setup, openIssue } from "./fixture.ts";

test("P9 | open cards converge, preserve draft and do not duplicate replies", async (t) => {
  const { a, b, pid, owner, member, before, api } = await setup(t);
  const route = "/issues/" + before.id + "/comments";
  await b.goto("/?project=" + pid);
  for (const page of [a, b]) {
    const ready = page.waitForResponse(
      (r) => new URL(r.url()).pathname === "/api" + route + "/page",
    );
    await openIssue(page, before);
    assert.deepEqual(await (await ready).json(), { items: [], total: 0 });
  }
  const input = (page: Page) => page.locator(".comment-form textarea");
  const texts = (page: Page) =>
    page.locator(".comment-content p").allTextContents();
  async function send(page: Page, text: string, author_id: number) {
    await input(page).fill(text);
    const [post] = await Promise.all([
      page.waitForResponse(
        (r) =>
          r.request().method() === "POST" &&
          new URL(r.url()).pathname === "/api" + route,
      ),
      page.locator(".comment-form button[type=submit]").click(),
    ]);
    assert.equal(post.status(), 201);
    const item = await post.json();
    assert.equal(item.issue_id, before.id);
    assert.equal(item.text, text);
    assert.equal(item.author_id, author_id);
    return item;
  }
  async function visible(page: Page, expected: string[]) {
    const end = Date.now() + 16000;
    let actual = await texts(page);
    while (actual.length < expected.length && Date.now() < end) {
      await page.waitForTimeout(150);
      actual = await texts(page);
    }
    t.diagnostic(
      (page === a ? "A" : "B") +
        " open thread expected=" +
        expected.length +
        " actual=" +
        actual.length,
    );
    assert.deepEqual(actual, expected);
  }
  const draft = "Моя чернетка";
  await input(a).fill(draft);
  const one = await send(b, "Відповідь колеги", member);
  assert.deepEqual(await api(a, "GET", route), [one]);
  await visible(b, [one.text]);
  await visible(a, [one.text]);
  assert.equal(await input(a).inputValue(), draft);
  // Fill a whole page while A is composing, then send A's reply before reopening.
  const history = [one];
  for (let i = 0; i < 20; i++) {
    const response = await b.request.post("/api" + route, {
      data: { author_id: member, text: "Допис " + i },
    });
    assert.equal(response.status(), 201);
    history.push(await response.json());
  }
  history.push(await send(a, draft, owner));
  const expected = history.map((c) => c.text);
  for (const page of [a, b]) {
    assert.deepEqual(await api(page, "GET", route), history);
    await visible(page, expected);
    assert.equal(await input(page).inputValue(), "");
  }
  // Another real polling cycle should not append duplicates.
  await a.waitForResponse(
    (r) => new URL(r.url()).pathname === "/api" + route + "/page",
    { timeout: 16000 },
  );
  for (const page of [a, b]) assert.deepEqual(await texts(page), expected);
  assert.equal(new Set(history.map((c) => c.id)).size, 22);
  t.diagnostic(
    "22 distinct comments in server order in both contexts, including a full intervening page.",
  );
});
