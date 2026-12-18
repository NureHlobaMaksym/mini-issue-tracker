// Manual compatibility check. Pass a separately built lab02-final checkout.
// Both filenames are created here. No path to an existing database is accepted.
import "../backend/test-env.mjs";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { copyFile, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createApp } from "../backend/dist/app.js";

assert.ok(process.argv[2], "Pass the root of a built lab02-final checkout");
const previous = await import(pathToFileURL(resolve(process.argv[2], "backend/dist/app.js")));
const dir = await mkdtemp(join(tmpdir(), "tracker-upgrade-"));
const source = join(dir, "source.sqlite");
const copy = join(dir, "copy.sqlite");
const hash = async file => createHash("sha256").update(await readFile(file)).digest("hex");
const credentials = { email: "copy@example.test", password: randomBytes(20).toString("hex") };
let cookie;
async function withApp(factory, file, action) {
  const app = await factory(file);
  try {
    await app.listen({ host: "127.0.0.1", port: 0 });
    const origin = await app.nest.getUrl();
    const api = async (path, method = "GET", data, expected = 200) => {
      const result = await fetch(origin + path, {
        method, headers: {
          ...(cookie ? { cookie } : {}),
          ...(data ? { "content-type": "application/json" } : {}),
        },
        body: JSON.stringify(data),
      });
      assert.equal(result.status, expected, method + " " + path);
      if (result.headers.has("set-cookie")) cookie = result.headers.get("set-cookie").split(";")[0];
      return result.json();
    };
    return await action(api);
  } finally {
    await app.close();
  }
}

try {
  const before = await withApp(previous.createApp, source, async api => {
    const { user } = await api("/auth/register", "POST", { ...credentials, name: "Owner" }, 201);
    const project = await api("/projects", "POST", { name: "Upgrade" }, 201);
    const path = "/projects/" + project.id;
    const invitation = await api(path + "/invitations", "POST", {}, 201);
    const members = await api(path + "/members");
    for (const title of ["First", "Друга", "Third"]) {
      await api(path + "/issues", "POST", { title, assignee_id: user.id }, 201);
    }
    await api("/issues/2/comments", "POST", { author_id: user.id, text: "Дані 😀" }, 201);
    await api("/issues/1", "DELETE");
    const issues = await api(path + "/issues");
    assert.deepEqual(issues.map(i => [i.id, i.display_number]), [[2, 1], [3, 2]]);
    assert.deepEqual((await api(path + "/issues/page?search=%232")).items, [issues[1]]);
    console.log("90910ca after DELETE 1: id=2 #1, id=3 #2, search #2 -> id=3");
    return { path, project, issues, user, members, invitation, comments: await api("/issues/2/comments") };
  });
  const fingerprint = await hash(source);
  await copyFile(source, copy);
  assert.equal(await hash(copy), fingerprint);
  console.log("Closed database copied and SHA-256 verified:", fingerprint);
  for (const step of ["upgrade", "restart"]) {
    await withApp(createApp, copy, async api => {
      const { path, user, issues, project, members, comments, invitation } = before;
      assert.deepEqual((await api("/auth/me")).user, user);
      assert.deepEqual(await api(path), project);
      assert.deepEqual(await api(path + "/members"), members);
      assert.ok((await api(path + "/invitations/active")).token === invitation.token);
      assert.deepEqual(await api("/issues/2/comments"), comments);
      const expected = issues.map(i => ({ ...i, display_number: i.id }));
      assert.deepEqual(await api(path + "/issues"), expected);
      assert.deepEqual((await api(path + "/issues/page?search=%232")).items, [expected[0]]);
      await api("/issues/1", "GET", undefined, 404);
      await api("/auth/logout", "POST", {});
      assert.deepEqual((await api("/auth/login", "POST", credentials)).user, user);
      console.log(step, "id=2 #2, id=3 #3, search #2 -> id=2. Session, login, owner, members, invitation, issue data and comments OK");
    });
  }
  assert.equal(await hash(source), fingerprint);
  console.log("Original unchanged");
} finally {
  await rm(dir, { recursive: true, force: true });
}
