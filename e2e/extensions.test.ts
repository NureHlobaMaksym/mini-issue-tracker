import assert from "node:assert/strict";
import { randomUUID, randomBytes } from "node:crypto";
import test from "node:test";
import { chromium } from "playwright-core";

test("P10 | LR2 profile, project, search and registration match actual Zod limits", async (t) => {
  const origin = process.env.LR3_ORIGIN!;
  assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
  const executablePath = process.env.LR3_BROWSER_PATH;
  const browser = await chromium.launch(
    executablePath ? { executablePath } : { channel: "chrome" },
  );
  t.after(() => browser.close());
  const a = await browser.newPage({ baseURL: origin });
  a.setDefaultTimeout(10000);
  const email = randomUUID() + "@example.test";
  const name = "😀".repeat(80);
  const projectName = "😀".repeat(500);
  const description = "Ї’Є" + "😄".repeat(497);
  const search = "😀".repeat(120);
  const password = randomBytes(16).toString("hex") + "🧪".repeat(96);
  async function check(
    path: string,
    status: number,
    method = "GET",
    data?: object,
  ) {
    const res = await a.request.fetch("/api" + path, { method, data });
    assert.equal(res.status(), status, path.split("?")[0]);
    return res.json();
  }
  // Establish the deployed API limits independently of native input truncation.
  for (const invalid of ["🔑".repeat(7), password + "1"]) {
    await check("/auth/register", 422, "POST", {
      name,
      email,
      password: invalid,
    });
  }
  const account = await check("/auth/register", 201, "POST", {
    name,
    email,
    password,
  });
  assert.equal(account.user.name, name);
  await check("/auth/profile", 422, "PATCH", { name: name + "Ї" });
  const old = await check("/projects", 201, "POST", {
    name: projectName,
    description,
  });
  for (const field of ["name", "description"]) {
    await check("/projects/" + old.id, 422, "PATCH", {
      [field]: old[field] + "Ї",
    });
  }
  assert.deepEqual(await check("/projects/" + old.id, 200), old);
  await check("/projects?search=" + encodeURIComponent(search), 200);
  await check("/projects?search=" + encodeURIComponent(search + "Ї"), 422);
  await check("/auth/logout", 200, "POST", {});
  t.diagnostic(
    "API accepted 80/500/500/120 code points, rejected +1. Registration password 7/128/129 -> 422/201/422.",
  );
  await a.goto("/");
  await a.getByRole("button", { name: "Реєстрація" }).click();
  async function type(selector: string, value: string) {
    const field = a.locator(selector).first();
    await field.fill("");
    await field.focus();
    await a.keyboard.insertText(value);
    return field.inputValue();
  }
  const newName = "Ї" + name.slice(2);
  const uiName = await type(".auth-card input[autocomplete=name]", newName);
  const uiPassword = await type(".auth-card input[type=password]", password);
  t.diagnostic(
    "Registration form retained " +
      [...uiName].length +
      "/80 and " +
      [...uiPassword].length +
      "/128 code points.",
  );
  assert.equal([...uiName].length, 80);
  assert.ok(uiPassword === password, "Full password must reach the form");
  await a
    .locator(".auth-card input[type=email]")
    .fill(randomUUID() + "@example.test");
  const [signup] = await Promise.all([
    a.waitForResponse(
      (r) => new URL(r.url()).pathname === "/api/auth/register",
    ),
    a.locator(".auth-submit").click(),
  ]);
  assert.equal(signup.status(), 201);
  assert.equal((await check("/auth/me", 200)).user.name, newName);
  await a.getByRole("button", { name: "Профіль" }).click();
  assert.equal(await type(".profile-form input", name), name);
  const [profile] = await Promise.all([
    a.waitForResponse((r) => new URL(r.url()).pathname === "/api/auth/profile"),
    a.locator(".profile-form button[type=submit]").click(),
  ]);
  assert.equal(profile.status(), 200);
  assert.equal((await check("/auth/me", 200)).user.name, name);
  await a.goto("/");
  assert.equal(
    await type(".projects-main .search-field input", search + "Ж"),
    search,
  );
  await a.getByRole("button", { name: "Новий проєкт" }).click();
  assert.equal(await type(".project-form input", projectName), projectName);
  assert.equal(await type(".project-form textarea", description), description);
  const [created] = await Promise.all([
    a.waitForResponse(
      (r) =>
        r.request().method() === "POST" &&
        new URL(r.url()).pathname === "/api/projects",
    ),
    a.locator(".project-form button[type=submit]").click(),
  ]);
  assert.equal(created.status(), 201);
  const data = await created.json();
  assert.equal(data.name, projectName);
  assert.equal(data.description, description);
  assert.deepEqual(await check("/projects/" + data.id, 200), data);
  t.diagnostic(
    "Full values from Vue matched API reads for profile and project.",
  );
});
