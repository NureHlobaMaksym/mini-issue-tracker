import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import type { TestContext } from "node:test";
import { chromium, type Page } from "playwright-core";

export interface Issue {
  id: number;
  display_number: number;
  title: string;
  description: string;
  status: "OPEN" | "IN_PROGRESS" | "CLOSED";
  priority: "low" | "medium" | "high";
  assignee_id: number | null;
  created_at: string;
}

const origin = process.env.LR3_ORIGIN ?? "";
assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
const original = {
  title: "Original title",
  description: "Initial description",
};

export async function setup(t: TestContext) {
  const executablePath = process.env.LR3_BROWSER_PATH;
  const browser = await chromium.launch(
    executablePath ? { executablePath } : { channel: "chrome" },
  );
  t.after(() => browser.close());
  t.diagnostic(
    `Browser ${browser.version()}, ${executablePath ? "explicit executable" : "chrome channel"}`,
  );
  async function client() {
    const context = await browser.newContext({ baseURL: origin });
    context.setDefaultTimeout(15000);
    return context.newPage();
  }
  const a = await client();
  const b = await client();
  assert.notEqual(a.context(), b.context());

  // Only print method, known route and status for setup. Never serialize credentials or headers.
  async function api(
    page: Page,
    method: string,
    route: string,
    status = 200,
    data?: object,
  ) {
    const label = `${page === a ? "A" : "B"} ${method} /api${route}`;
    const res = await page.request
      .fetch("/api" + route, {
        method,
        data,
        headers: { Origin: origin },
        maxRedirects: 0,
      })
      .catch(() => {
        throw new Error(`Request failed: ${label}`);
      });
    t.diagnostic(`${label} → ${res.status()}`);
    assert.equal(res.status(), status, label);
    return res.json();
  }

  async function signIn(page: Page, actor: string) {
    const name = "Synthetic " + actor;
    const email = randomUUID() + "@example.test";
    const password = randomBytes(24).toString("hex");
    await api(page, "GET", "/auth/me", 401);
    const registered = await api(page, "POST", "/auth/register", 201, {
      name,
      email,
      password,
    });
    await api(page, "POST", "/auth/logout", 200, {});
    await api(page, "GET", "/auth/me", 401);
    await page.goto("/");
    const status = await (async () => {
      await page.locator('.auth-card input[type="email"]').fill(email);
      await page.locator('.auth-card input[type="password"]').fill(password);
      const [login] = await Promise.all([
        page.waitForResponse(
          (r) =>
            r.url() === origin + "/api/auth/login" &&
            r.request().method() === "POST",
        ),
        page.locator(".auth-submit").click(),
      ]);
      return login.status();
    })().catch(() => {
      throw new Error("Login UI failed for " + actor);
    });
    t.diagnostic(`${actor} POST /api/auth/login (Vue) → ${status}`);
    assert.equal(status, 200);
    const { user } = await api(page, "GET", "/auth/me");
    assert.ok(Number.isSafeInteger(user.id) && user.id > 0);
    assert.ok(
      user.id === registered.user.id &&
        user.email === email &&
        user.name === name,
    );
    t.diagnostic(`${actor} authenticated user_id=${user.id}`);
    return user.id as number;
  }

  const owner = await signIn(a, "A");
  const member = await signIn(b, "B");
  assert.notEqual(member, owner);
  const project = await api(a, "POST", "/projects", 201, {
    name: "Synthetic board",
    description: "",
  });
  const pid: number = project.id;
  assert.ok(Number.isSafeInteger(pid) && pid > 0);
  assert.equal(project.owner_id, owner);
  const path = "/projects/" + pid;
  await api(b, "GET", path, 404);
  const invitation = await api(a, "POST", path + "/invitations", 201, {});
  assert.ok(
    typeof invitation.token === "string" && invitation.token.length > 0,
  );
  const accepted = await api(b, "POST", "/invitations/accept", 200, {
    token: invitation.token,
  });
  assert.equal(accepted.project_id, pid);
  assert.equal(accepted.user.id, member);
  for (const [page, id] of [
    [a, owner],
    [b, member],
  ] as const) {
    assert.equal((await api(page, "GET", "/auth/me")).user.id, id);
    assert.equal((await api(page, "GET", path)).id, pid);
  }
  t.diagnostic(
    `Two distinct contexts, project_id=${pid}, owner=${owner}, member=${member}`,
  );

  async function read(page: Page, id: number): Promise<Issue> {
    const data = await api(page, "GET", "/issues/" + id);
    t.diagnostic("Read issue " + JSON.stringify(data));
    return data;
  }

  async function submit(page: Page, id?: number) {
    const method = id ? "PATCH" : "POST";
    const route = id ? "/issues/" + id : path + "/issues";
    const [res] = await Promise.all([
      page.waitForResponse(
        (r) =>
          r.url() === origin + "/api" + route &&
          r.request().method() === method,
      ),
      page.locator('.issue-form button[type="submit"]').click(),
    ]);
    const result: Issue = await res.json();
    const raw = res.request().postData();
    t.diagnostic(
      `${page === a ? "A" : "B"} ${method} /api${route} ${raw} → ${res.status()} ${JSON.stringify(result)}`,
    );
    assert.equal(res.status(), id ? 200 : 201);
    await page.locator(".issue-form").waitFor({ state: "detached" });
    return { body: res.request().postDataJSON(), result };
  }

  await a.goto("/?project=" + pid);
  await a.getByRole("button", { name: "Нова заявка" }).click();
  await form(a).title.fill(original.title);
  await form(a).description.fill(original.description);
  const created = await submit(a);
  const { id, created_at } = created.result;
  assert.ok(Number.isSafeInteger(id) && id > 0);
  assert.equal(new Date(created_at).toISOString(), created_at);
  const fields = {
    ...original,
    priority: "medium",
    assignee_id: null,
  } as const;
  assert.deepEqual(created.body, fields);
  const before: Issue = {
    ...fields,
    id,
    created_at,
    display_number: 1,
    status: "OPEN",
  };
  assert.deepEqual(created.result, before);
  assert.deepEqual(await read(a, id), before);
  return { a, b, owner, member, before, read, submit, api, pid };
}

export function form(page: Page) {
  return {
    title: page.locator(".issue-form input"),
    description: page.locator(".issue-form textarea"),
  };
}

export async function edit(page: Page, expected: Issue) {
  await page.locator(".edit-pencil").click();
  const draft = form(page);
  assert.equal(await draft.title.inputValue(), expected.title);
  assert.equal(await draft.description.inputValue(), expected.description);
  return draft;
}

export async function openIssue(page: Page, expected: Issue) {
  await page
    .getByRole("button", {
      name: expected.title + ". Відкрити заявку",
      exact: true,
    })
    .click();
  assert.equal(
    await page.locator(".detail-title").textContent(),
    expected.title,
  );
}

export async function assertLocal(page: Page, expected: Issue) {
  assert.equal(
    await page.locator(".detail-title").textContent(),
    expected.title,
  );
  const text = page.locator(".detail-description");
  if (expected.description)
    assert.equal(await text.textContent(), expected.description);
  else assert.equal(await text.count(), 0);
  await page
    .getByRole("button", {
      name: expected.title + ". Відкрити заявку",
      exact: true,
    })
    .waitFor();
}
