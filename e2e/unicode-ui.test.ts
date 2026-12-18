import assert from "node:assert/strict";
import test from "node:test";
import type { Locator } from "playwright-core";
import { setup, openIssue, edit, form } from "./fixture.ts";

test("P10 | actual typing in create, edit and comment controls, validation and GET", async (t) => {
  const { a, b, pid, before, api, owner } = await setup(t);
  const title = "😀".repeat(120);
  const description = "Ї’Є𐍈" + "😄".repeat(1996);
  const text = "  п'ять, п’ять е\u0301 ";
  const note = text + "🧪".repeat(999 - [...text].length) + " ";
  assert.equal([...description].length, 2000);
  assert.equal([...note].length, 1000);
  async function type(input: Locator, value: string) {
    await input.fill("");
    await input.focus();
    await a.keyboard.insertText(value);
    const actual = await input.inputValue();
    t.diagnostic(
      "Typed " +
        [...value].length +
        " code points, retained " +
        [...actual].length,
    );
    assert.equal([...actual].length, [...value].length);
    assert.equal(actual, value);
  }
  let writes = 0;
  a.on("request", (r) => {
    if (["POST", "PATCH"].includes(r.method())) writes++;
  });
  const save = a.locator(".issue-form button[type=submit]");
  const fields = form(a);
  await a.getByRole("button", { name: "Нова заявка" }).click();
  await type(fields.title, title);
  await type(fields.description, description + "😀");
  await save.click();
  await a.locator(".issue-form [role=alert]").waitFor();
  assert.equal(writes, 0);
  await type(fields.description, description);
  const [created] = await Promise.all([
    a.waitForResponse(
      (r) =>
        r.request().method() === "POST" &&
        new URL(r.url()).pathname === "/api/projects/" + pid + "/issues",
    ),
    save.click(),
  ]);
  assert.equal(created.status(), 201);
  const row = await created.json();
  assert.equal(row.title, title);
  assert.equal(row.description, description);
  assert.deepEqual(await api(b, "GET", "/issues/" + row.id), row);
  await a.locator(".issue-form").waitFor({ state: "detached" });
  await openIssue(a, before);
  await edit(a, before);
  for (const invalid of ["і😀", title + "ї"]) {
    await type(fields.title, invalid);
    await save.click();
    await a.locator(".issue-form [role=alert]").waitFor();
    assert.equal(writes, 1);
  }
  await type(fields.title, "  " + title + " ");
  await type(fields.description, description);
  const path = "/issues/" + before.id;
  const [updated] = await Promise.all([
    a.waitForResponse(
      (r) =>
        r.request().method() === "PATCH" &&
        new URL(r.url()).pathname === "/api" + path,
    ),
    save.click(),
  ]);
  const expected = { ...before, title, description };
  assert.equal(updated.status(), 200);
  assert.deepEqual(await updated.json(), expected);
  assert.deepEqual(await api(b, "GET", path), expected);
  const comment = a.locator(".comment-form textarea");
  const send = a.locator(".comment-form button[type=submit]");
  await type(comment, note + "😀");
  await send.click();
  await a.locator(".comment-section [role=alert]").waitFor();
  assert.equal(writes, 2);
  await type(comment, note);
  const [posted] = await Promise.all([
    a.waitForResponse(
      (r) =>
        r.request().method() === "POST" &&
        new URL(r.url()).pathname === "/api" + path + "/comments",
    ),
    send.click(),
  ]);
  assert.equal(posted.status(), 201);
  const result = await posted.json();
  assert.equal(result.text, note);
  assert.equal(result.author_id, owner);
  assert.deepEqual(await api(b, "GET", path + "/comments"), [result]);
  assert.equal(await a.locator(".comment-content p").textContent(), note);
  assert.equal(writes, 3);
  t.diagnostic(
    "Three valid writes only. Exact cross-session GET for title, description and comment.",
  );
});
