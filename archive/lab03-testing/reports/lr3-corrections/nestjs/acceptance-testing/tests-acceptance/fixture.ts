import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { TestContext } from "node:test";
import { createApp } from "../src/app.js";
import type { Issue } from "../src/modules/issues/interfaces/issue.interface.js";

type Method = "GET" | "POST" | "PATCH" | "DELETE";
export type Operation = [method: Method, path: string, body?: object];
type User = { id: number; name: string; email: string };
type Project = { id: number; name: string; owner_id: number };
type Invitation = { token: string; expires_at: string; fingerprint: string };
type Comment = {
  id: number;
  issue_id: number;
  author_id: number;
  text: string;
  created_at: string;
};

export function session(header: string | null) {
  assert.ok(
    header && /^[\w]+=[^;]+;/.test(header) && /;\s*HttpOnly\b/i.test(header),
    "Session cookie expected",
  );
  return header.split(";")[0]!;
}

function checkGenerated(record: { id: number; created_at: string }) {
  assert.ok(Number.isSafeInteger(record.id) && record.id > 0);
  assert.equal(new Date(record.created_at).toISOString(), record.created_at);
}

export async function fixture(t: TestContext) {
  const dir = await mkdtemp(join(tmpdir(), "lr3-accept-"));
  const file = join(dir, "test.sqlite");
  let app: Awaited<ReturnType<typeof createApp>> | undefined;
  let origin: string;
  async function start() {
    await app?.close();
    app = await createApp(file);
    await app.listen({ host: "127.0.0.1", port: 0 });
    origin = await app.nest.getUrl();
    assert.match(origin, /^http:\/\/127\.0\.0\.1:\d+$/);
  }
  t.after(async () => {
    try {
      await app?.close();
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
  await start();

  function client(cookie = "") {
    async function request<T = unknown>(
      method: Method,
      path: string,
      status: number,
      body?: object,
    ) {
      const response = await fetch(origin + path, {
        method,
        redirect: "error",
        signal: AbortSignal.timeout(10000),
        headers: {
          ...(cookie ? { cookie } : {}),
          ...(body ? { "content-type": "application/json" } : {}),
        },
        body: JSON.stringify(body),
      });
      const label =
        method +
        " " +
        path.replace(/^\/invitations\/.+$/, "/invitations/:token");
      assert.equal(response.status, status, label);
      assert.match(
        response.headers.get("content-type") ?? "",
        /^application\/json\b/i,
        label,
      );
      return {
        data: (await response.json()) as T,
        header: response.headers.get("set-cookie"),
      };
    }

    async function get<T = unknown>(path: string) {
      return (await request<T>("GET", path, 200)).data;
    }

    async function reject(
      [method, path, body]: Operation,
      status: number,
      code: string,
      field?: string,
    ) {
      const { data, header } = await request<{ error: { message: string } }>(
        method,
        path,
        status,
        body,
      );
      assert.ok(header === null, "Rejected request must not issue a session");
      assert.ok(
        typeof data.error?.message === "string" &&
          data.error.message.trim().length > 0,
      );
      assert.deepEqual(data, {
        error: {
          code,
          message: data.error.message,
          ...(field ? { field } : {}),
        },
      });
    }
    return { request, get, reject };
  }

  const guest = client();
  async function register(name: string, invite_token?: string) {
    const email = randomUUID() + "@example.test";
    const password = randomBytes(24).toString("hex");
    const { data, header } = await guest.request<{ user: User }>(
      "POST",
      "/auth/register",
      201,
      {
        name,
        email,
        password,
        invite_token,
      },
    );
    const id = data.user.id;
    assert.ok(Number.isSafeInteger(id) && id > 0);
    const user = { id, name, email };
    assert.deepEqual(data, { user });
    const api = client(session(header));
    assert.deepEqual(await api.get("/auth/me"), { user });
    return { ...api, id, name, user, credentials: { email, password } };
  }

  const owner = await register("Owner");
  const { data: project } = await owner.request<Project>(
    "POST",
    "/projects",
    201,
    {
      name: "Test project",
      description: "Private",
    },
  );
  assert.equal(project.owner_id, owner.id);
  const p = "/projects/" + project.id;
  assert.deepEqual(await owner.get(p), project);

  async function invite() {
    const { data } = await owner.request<Invitation>(
      "POST",
      p + "/invitations",
      201,
      {},
    );
    assert.ok(typeof data.token === "string" && data.token.length > 0);
    return data;
  }

  async function joinProject() {
    const { token } = await invite();
    return register("Member", token);
  }

  async function createIssue(assignee_id: number | null = null) {
    const body = {
      title: "Тестова заявка",
      description: "  Опис\nрядок 2  ",
      priority: "medium",
      assignee_id,
    };
    const { data } = await owner.request<Issue>(
      "POST",
      p + "/issues",
      201,
      body,
    );
    checkGenerated(data);
    assert.deepEqual(data, {
      ...body,
      status: "OPEN",
      id: data.id,
      display_number: 1,
      created_at: data.created_at,
    });
    const path = "/issues/" + data.id;
    assert.deepEqual(await owner.get(path), data);
    return { initial: data, path };
  }

  async function comment(actor: typeof owner, id: number, text: string) {
    const body = { author_id: actor.id, text };
    const { data } = await actor.request<Comment>(
      "POST",
      "/issues/" + id + "/comments",
      201,
      body,
    );
    checkGenerated(data);
    assert.deepEqual(data, {
      ...body,
      issue_id: id,
      id: data.id,
      created_at: data.created_at,
    });
    return data;
  }

  return {
    guest,
    client,
    owner,
    project,
    p,
    register,
    invite,
    joinProject,
    createIssue,
    comment,
    restart: start,
  };
}

export type Actor = Awaited<ReturnType<typeof fixture>>["owner"];

export async function patchIssue(
  actor: Actor,
  before: Issue,
  changes:
    | Partial<Pick<Issue, "title" | "description" | "priority" | "assignee_id">>
    | Pick<Issue, "status">,
) {
  const path = "/issues/" + before.id;
  const target = "status" in changes ? path + "/status" : path;
  const expected = { ...before, ...changes };
  const { data } = await actor.request("PATCH", target, 200, changes);
  assert.deepEqual(data, expected, "PATCH response");
  assert.deepEqual(await actor.get(path), expected, "subsequent GET");
  return expected;
}
