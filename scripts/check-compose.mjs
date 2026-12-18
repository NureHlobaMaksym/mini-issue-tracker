// Use only on the newly created local Compose project after its health check.
import assert from "node:assert/strict";
import { randomBytes, randomUUID, createHash } from "node:crypto";
import { readFile } from "node:fs/promises";

const origin = "http://127.0.0.1:3100";
const spec = await readFile(new URL("../docs/openapi.json", import.meta.url));
for (const path of ["/health", "/docs", "/docs/", "/docs/json", "/auth/me"]) {
  const res = await fetch(origin + path, { redirect: "error" });
  assert.equal(res.status, path === "/auth/me" ? 401 : 200);
  console.log("GET", path, res.status);
  if (path === "/health") assert.deepEqual(await res.json(), { status: "ok" });
  else if (path === "/docs/json") {
    assert.ok(spec.equals(Buffer.from(await res.arrayBuffer())));
    console.log("Exact OpenAPI SHA-256", createHash("sha256").update(spec).digest("hex"));
  } else if (path.startsWith("/docs")) assert.match(await res.text(), /SwaggerUIBundle/);
}
if (process.argv[2] === "--fresh") {
  let cookie;
  async function send(path, method, data, status) {
    const res = await fetch(origin + path, {
      method, redirect: "error",
      headers: { "content-type": "application/json", Origin: origin, ...(cookie ? { cookie } : {}) },
      body: JSON.stringify(data),
    });
    console.log(method, path, res.status);
    assert.equal(res.status, status);
    if (res.headers.has("set-cookie")) cookie = res.headers.get("set-cookie").split(";")[0];
    return res.json();
  }
  await send("/auth/register", "POST", {
    name: "Compose", email: randomUUID() + "@example.test", password: randomBytes(20).toString("hex"),
  }, 201);
  const p = await send("/projects", "POST", { name: "Smoke" }, 201);
  const item = await send("/projects/" + p.id + "/issues", "POST", { title: "Заявка 😀" }, 201);
  assert.equal(item.display_number, 1);
  assert.equal(item.title, "Заявка 😀");
  const path = "/issues/" + item.id;
  const expected = { ...item, priority: "high" };
  assert.deepEqual(await send(path, "PATCH", { priority: "high" }, 200), expected);
  assert.deepEqual(await send(path, "GET", undefined, 200), expected);
  await send("/auth/logout", "POST", {}, 200);
  console.log("Fresh project #1, priority saved, exact GET verified");
}
