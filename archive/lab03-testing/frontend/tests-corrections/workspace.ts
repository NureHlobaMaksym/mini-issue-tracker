import assert from "node:assert/strict";
import { dirname, resolve } from "node:path";
import type { TestContext } from "node:test";
import playwright, { type Page, type Response } from "playwright-core";
import { createServer } from "vite";
import { context } from "../../backend/tests/context.js";
import type { Issue } from "../src/interfaces/issue.interface";

export const initial = {
  title: "Original title",
  description: "Initial description",
  priority: "medium",
} as const;

export async function workspace(t: TestContext) {
  const { app, dbPath } = await context(t);
  const api = await app.listen({ host: "127.0.0.1", port: 0 });
  const server = await createServer({
    root: resolve("frontend"),
    cacheDir: resolve(dirname(dbPath), "vite"),
    server: {
      host: "127.0.0.1",
      port: 0,
      hmr: false,
      proxy: { "/api": { target: api } },
    },
  });
  const browser = await playwright.chromium.launch({ channel: "chrome" });
  t.after(async () => {
    await browser.close();
    await server.close();
  });
  await server.listen();
  const url = server.resolvedUrls!.local[0]!;
  t.diagnostic(
    `Chrome ${browser.version()} · Vite /api → Fastify · temporary SQLite`,
  );

  async function client() {
    const page = await (await browser.newContext()).newPage();
    page.setDefaultTimeout(15_000);
    await page.goto(url);
    return page;
  }

  async function request(
    path: string,
    method: string,
    body?: object,
  ): Promise<Issue> {
    const response = await fetch(api + path, {
      method,
      headers: body && { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = (await response.json()) as Issue;
    t.diagnostic(
      `${method} ${path} ${JSON.stringify(body) ?? ""} → ${response.status} ${JSON.stringify(data)}`,
    );
    assert.equal(response.status, method === "POST" ? 201 : 200);
    return data;
  }

  async function seed(title: string = initial.title) {
    const input = { ...initial, title };
    const { id, created_at } = await request("/issues", "POST", input);
    assert.ok(Number.isSafeInteger(id) && id > 0);
    assert.equal(new Date(created_at).toISOString(), created_at);
    const issue: Issue = {
      ...input,
      id,
      created_at,
      status: "OPEN",
      assignee_id: 1,
    };
    const path = `/issues/${id}`;
    assert.deepEqual(await request(path, "PATCH", { assignee_id: 1 }), issue);
    assert.deepEqual(await request(path, "GET"), issue);
    return issue;
  }

  async function submit(page: Page, actor: string, id?: number) {
    const method = id === undefined ? "POST" : "PATCH";
    const path = id === undefined ? "/api/issues" : `/api/issues/${id}`;
    const matches = (r: Response) =>
      r.request().method() === method && new URL(r.url()).pathname === path;
    const [response] = await Promise.all([
      page.waitForResponse(matches),
      page.locator('.issue-form button[type="submit"]').click(),
    ]);
    const result = await response.json();
    const raw = response.request().postData();
    t.diagnostic(
      `${actor} ${method} ${path} ${raw} → ${response.status()} ${JSON.stringify(result)}`,
    );
    assert.equal(response.status(), method === "POST" ? 201 : 200);
    await page.locator(".detail-title").waitFor();
    return { body: response.request().postDataJSON(), result };
  }

  return {
    client,
    seed,
    submit,
    get: (id: number) => request(`/issues/${id}`, "GET"),
  };
}

export function form(page: Page) {
  const root = page.locator(".issue-form");
  return {
    title: root.locator("input"),
    description: root.locator("textarea"),
    priority: root.locator("select").nth(0),
    assignee: root.locator("select").nth(1),
  };
}

export async function edit(page: Page, expected: Issue) {
  await page.getByRole("button", { name: "Редагувати заявку" }).click();
  const fields = form(page);
  await fields.assignee
    .locator('option[value="2"]')
    .waitFor({ state: "attached" });
  assert.equal(await fields.title.inputValue(), expected.title);
  assert.equal(await fields.description.inputValue(), expected.description);
  assert.equal(await fields.priority.inputValue(), expected.priority);
  assert.equal(
    await fields.assignee.inputValue(),
    String(expected.assignee_id ?? ""),
  );
  return fields;
}

export async function openIssue(page: Page, issue: Issue) {
  await page.getByRole("button", { name: issue.title, exact: true }).click();
  return edit(page, issue);
}
