import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import test from "node:test";
import { isDeepStrictEqual } from "node:util";
import {
  fixture,
  patchIssue,
  session,
  type Actor,
  type Operation,
} from "./fixture.js";

function projectActions(p: string, userId: number): Operation[] {
  return [
    ["PATCH", p, { name: "Unauthorized rename" }],
    ["DELETE", p],
    ["DELETE", p + "/members/" + userId],
    ["POST", p + "/invitations", {}],
    ["GET", p + "/invitations/active"],
  ];
}

function issueActions(path: string, actorId: number): Operation[] {
  return [
    ["GET", path],
    ["PATCH", path, { title: "Unauthorized edit" }],
    ["PATCH", path + "/status", { status: "CLOSED" }],
    ["DELETE", path],
    ["GET", path + "/comments"],
    ["GET", path + "/comments/page"],
    [
      "POST",
      path + "/comments",
      { author_id: actorId, text: "Unauthorized comment" },
    ],
  ];
}

// The owner reads back the protected resources, including the complete active invitation.
// Keep its value out of assertion diffs and diagnostics.
async function observer(owner: Actor, p: string, path: string) {
  async function read() {
    return {
      project: await owner.get(p),
      members: await owner.get(p + "/members"),
      issues: await owner.get(p + "/issues"),
      issue: await owner.get(path),
      comments: await owner.get(path + "/comments"),
    };
  }
  const before = await read();
  const active = await owner.get(p + "/invitations/active");
  return async () => {
    assert.deepEqual(await read(), before);
    assert.ok(
      isDeepStrictEqual(await owner.get(p + "/invitations/active"), active),
      "Invitation changed",
    );
  };
}

test("S1 | login errors, real session, logout and replay of retired cookie", async (t) => {
  const { guest, owner, client, p, project, createIssue } = await fixture(t);
  const { initial, path } = await createIssue();
  const unchanged = await observer(owner, p, path);
  await guest.reject(["GET", "/auth/me"], 401, "authentication_required");
  for (const credentials of [
    { ...owner.credentials, password: randomBytes(24).toString("hex") },
    { ...owner.credentials, email: "unknown@example.test" },
  ]) {
    await guest.reject(
      ["POST", "/auth/login", credentials],
      401,
      "invalid_credentials",
    );
  }
  const login = await guest.request(
    "POST",
    "/auth/login",
    200,
    owner.credentials,
  );
  assert.deepEqual(login.data, { user: owner.user });
  const signedIn = client(session(login.header));
  assert.deepEqual(await signedIn.get("/auth/me"), { user: owner.user });
  assert.deepEqual(await signedIn.get(p), project);
  assert.deepEqual(await signedIn.get(path), initial);
  const logout = await signedIn.request("POST", "/auth/logout", 200, {});
  assert.deepEqual(logout.data, { ok: true });
  assert.ok(
    logout.header &&
      /^[\w]+=;/.test(logout.header) &&
      /;\s*Max-Age=0\b/i.test(logout.header),
  );
  // Deliberately keep sending the cookie obtained BEFORE logout.
  await signedIn.reject(["GET", "/auth/me"], 401, "authentication_required");
  await signedIn.reject(["GET", p], 401, "authentication_required");
  await signedIn.reject(
    ["PATCH", path, { priority: "high" }],
    401,
    "authentication_required",
  );
  await unchanged();
  t.diagnostic(
    "Login errors 401, login and logout 200, old session 401 on identity, project and write. Registration session still valid.",
  );
});

test("S2 | guest and outsider cannot read or change private project, issue or comments", async (t) => {
  const { guest, owner, register, p, createIssue, comment, invite } =
    await fixture(t);
  const outsider = await register("Outsider");
  const { path, initial } = await createIssue(owner.id);
  const note = await comment(owner, initial.id, "Private comment");
  assert.deepEqual(await owner.get(path + "/comments"), [note]);
  await invite();
  const unchanged = await observer(owner, p, path);
  const projectRequests: Operation[] = [
    ["GET", p],
    ["GET", p + "/members"],
    ["GET", p + "/users"],
    ["GET", p + "/issues"],
    ["GET", p + "/issues/page"],
    ["GET", p + "/issues/statistics"],
    ["POST", p + "/issues", { title: "Unauthorized creation" }],
    ...projectActions(p, owner.id),
  ];
  await guest.reject(["GET", "/projects"], 401, "authentication_required");
  const empty = { items: [], total: 0 };
  assert.deepEqual(await outsider.get("/projects"), empty);
  const direct = issueActions(path, outsider.id);
  for (const operation of [...projectRequests, ...direct]) {
    await guest.reject(operation, 401, "authentication_required");
    if (operation[0] !== "GET") await unchanged();
    const isProject = operation[1].startsWith("/projects/");
    await outsider.reject(
      operation,
      404,
      isProject ? "project_not_found" : "issue_not_found",
    );
    if (operation[0] !== "GET") await unchanged();
  }
  await outsider.reject(
    [
      "POST",
      path + "/comments",
      { author_id: owner.id, text: "Forged author" },
    ],
    403,
    "access_denied",
  );
  await unchanged();
  assert.deepEqual(await outsider.get("/projects"), empty);
  t.diagnostic(
    projectRequests.length +
      direct.length +
      " protected operations per identity. Guest 401, outsider 404, forged author 403. Owner read-back unchanged.",
  );
});

test("S3 | owner invitation, public preview, authenticated acceptance, single use and role limits", async (t) => {
  const { guest, owner, register, invite, project, p, createIssue, comment } =
    await fixture(t);
  const member = await register("Member");
  const other = await register("Other");
  const { path, initial } = await createIssue();
  await member.reject(["GET", p], 404, "project_not_found");
  const link = await invite();
  const token = link.token;
  const preview = "/invitations/" + token;
  assert.ok(
    isDeepStrictEqual(await invite(), link),
    "Existing active invitation must be reused",
  );
  const active = await owner.get<{ active: boolean; token: string }>(
    p + "/invitations/active",
  );
  assert.ok(active.active && active.token === token);
  assert.ok(
    isDeepStrictEqual(await guest.get(preview), {
      project_name: project.name,
      expires_at: link.expires_at,
    }),
  );
  const unused = await observer(owner, p, path);
  const accept: Operation = ["POST", "/invitations/accept", { token }];
  await guest.reject(accept, 401, "authentication_required");
  await unused();
  const result = await member.request("POST", "/invitations/accept", 200, {
    token,
  });
  assert.deepEqual(result.data, { user: member.user, project_id: project.id });
  assert.deepEqual(await member.get(p), project);
  assert.deepEqual(await member.get("/projects"), {
    items: [project],
    total: 1,
  });
  assert.deepEqual(await member.get(p + "/issues"), [initial]);
  const users = [owner, member].map(({ id, name }) => ({ id, name }));
  assert.deepEqual(await owner.get(p + "/members"), { items: users, total: 2 });
  const used = await owner.get<{ active: boolean; reason: string }>(
    p + "/invitations/active",
  );
  assert.ok(
    used.active === false && used.reason === "used" && !("token" in used),
  );
  const saved = await patchIssue(member, initial, { assignee_id: member.id });
  assert.deepEqual(await owner.get(path), saved);
  const posted = await comment(member, initial.id, "Member comment");
  assert.deepEqual(await owner.get(path + "/comments"), [posted]);
  assert.deepEqual(await member.get(path + "/comments/page"), {
    items: [posted],
    total: 1,
  });
  const unchanged = await observer(owner, p, path);
  await guest.reject(["GET", preview], 410, "invalid_invitation");
  await other.reject(accept, 410, "invalid_invitation");
  await other.reject(["GET", p], 404, "project_not_found");
  await unchanged();
  for (const operation of projectActions(p, owner.id)) {
    await member.reject(operation, 403, "access_denied");
    await unchanged();
  }
  await member.reject(
    [
      "POST",
      path + "/comments",
      { author_id: owner.id, text: "Forged author" },
    ],
    403,
    "access_denied",
  );
  await unchanged();
  await owner.reject(
    ["DELETE", p + "/members/" + owner.id],
    409,
    "state_conflict",
  );
  await unchanged();
  t.diagnostic(
    "Preview 200, unauthenticated acceptance 401, acceptance 200, reuse 410. Member writes allowed, owner actions 403, owner removal 409.",
  );
});

test("S4 | invite at registration, per-project membership and loss of access after removal", async (t) => {
  const { owner, joinProject, p, createIssue, comment } = await fixture(t);
  const member = await joinProject();
  const { initial, path } = await createIssue(member.id);
  const note = await comment(member, initial.id, "Keep this comment");
  const second = await owner.request<{ id: number }>("POST", "/projects", 201, {
    name: "Unshared",
  });
  await member.reject(
    ["GET", "/projects/" + second.data.id],
    404,
    "project_not_found",
  );
  assert.deepEqual(await member.get(path), initial);
  assert.deepEqual(
    (await owner.request("DELETE", p + "/members/" + member.id, 200)).data,
    { ok: true },
  );
  assert.deepEqual(await owner.get(p + "/users"), [
    { id: owner.id, name: owner.name },
  ]);
  assert.deepEqual(await owner.get(path), { ...initial, assignee_id: null });
  assert.deepEqual(await owner.get(path + "/comments"), [note]);
  const unchanged = await observer(owner, p, path);
  assert.deepEqual(await member.get("/auth/me"), { user: member.user });
  assert.deepEqual(await member.get("/projects"), { items: [], total: 0 });
  await member.reject(["GET", p], 404, "project_not_found");
  for (const operation of issueActions(path, member.id)) {
    await member.reject(operation, 404, "issue_not_found");
  }
  await unchanged();
  t.diagnostic(
    "Unshared project 404. Removal 200, assignee cleared, comment preserved. Valid session, direct project and issue access revoked.",
  );
});
