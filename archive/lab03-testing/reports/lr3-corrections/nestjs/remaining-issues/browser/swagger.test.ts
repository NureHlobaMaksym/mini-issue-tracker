import assert from "node:assert/strict";
import test from "node:test";
import { chromium } from "playwright-core";

test("P7 | Swagger UI loads local assets and executes GET /health through the proxy", async (t) => {
  const origin = process.env.LR3_ORIGIN!;
  assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
  const executablePath = process.env.LR3_BROWSER_PATH;
  const browser = await chromium.launch(
    executablePath ? { executablePath } : { channel: "chrome" },
  );
  t.after(() => browser.close());
  const page = await browser.newPage();
  const external: string[] = [];
  await page.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.origin === origin) return route.continue();
    external.push(url.origin);
    return route.abort();
  });
  const doc = await page.goto(origin + "/api/docs");
  assert.equal(doc?.status(), 200);
  const health = page
    .locator(".opblock-get")
    .filter({ hasText: "/health" })
    .first();
  await health.locator(".opblock-summary").click({ timeout: 15000 });
  await health.locator(".try-out__btn").click();
  const [response] = await Promise.all([
    page.waitForResponse((r) => new URL(r.url()).pathname === "/api/health", {
      timeout: 12000,
    }),
    health.locator("button.execute").click(),
  ]);
  assert.equal(response.status(), 200);
  assert.deepEqual(await response.json(), { status: "ok" });
  assert.deepEqual(external, []);
  t.diagnostic(
    "Swagger UI rendered " +
      (await page.locator(".opblock").count()) +
      " operations. GET /api/health 200. No third-party requests.",
  );
});
