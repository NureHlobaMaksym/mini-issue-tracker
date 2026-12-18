import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import test, { type TestContext } from "node:test";
import { RequestMethod } from "@nestjs/common";
import { METHOD_METADATA, PATH_METADATA } from "@nestjs/common/constants.js";
import { ModulesContainer } from "@nestjs/core";
import Ajv from "ajv";
import { createApp } from "../src/app.js";

type Method = "GET" | "PATCH" | "DELETE" | "POST";
type Schema = Record<string, unknown>;
type Content = { content: { "application/json": { schema: Schema } } };
type Operation = {
  security?: object[];
  requestBody?: Content;
  parameters: {
    name: string;
    in: string;
    required?: boolean;
    schema: Schema;
  }[];
  responses: Record<number, Content>;
};
type Spec = {
  openapi: string;
  paths: Record<string, Record<string, Operation>>;
  components: {
    schemas: Record<string, Schema>;
    securitySchemes: { session: Schema };
  };
  security: object[];
};

async function inspect(t: TestContext) {
  const app = await createApp(":memory:");
  t.after(() => app.close());
  const routes = new Map<string, boolean>();
  for (const mod of app.nest.get(ModulesContainer).values()) {
    for (const controller of mod.controllers.values()) {
      const type = controller.metatype!;
      const prefix = Reflect.getMetadata(PATH_METADATA, type);
      for (const name of Object.getOwnPropertyNames(type.prototype)) {
        const handler = type.prototype[name];
        const method = Reflect.getMetadata(METHOD_METADATA, handler);
        if (method === undefined) continue;
        const sub = Reflect.getMetadata(PATH_METADATA, handler);
        for (const suffix of [sub].flat()) {
          const path = ("/" + prefix + "/" + suffix)
            .replace(/\/+/g, "/")
            .replace(/\/$/, "")
            .replace(/:(\w+)/g, "{$1}");
          routes.set(
            RequestMethod[method] + " " + path,
            Reflect.getMetadata("publicRoute", handler) === true,
          );
        }
      }
    }
  }
  assert.ok(routes.size > 0);
  return { app, routes };
}

test("P6 | README links the current guide and the guide lists the actual Nest operations", async (t) => {
  const { routes } = await inspect(t);
  const read = async (name: string) =>
    readFile("../" + name, "utf8").catch((err: NodeJS.ErrnoException) => {
      if (err.code === "ENOENT") return "";
      throw err;
    });
  const guide = await read("docs/lr3-current.md");
  const readme = await read("README.md");
  const rows = Array.from(
    guide.matchAll(/^\| (GET|PATCH|POST|DELETE) (\S+) \|/gm),
    (m) => m[1] + " " + m[2],
  );
  t.diagnostic(
    "Nest operations=" +
      routes.size +
      " guide rows=" +
      rows.length +
      " README link=" +
      readme.includes("docs/lr3-current.md"),
  );
  assert.deepEqual(rows.sort(), [...routes.keys()].sort());
  assert.ok(readme.includes("docs/lr3-current.md"));
  for (const item of [
    "NestJS",
    "TypeORM",
    "SQLite",
    "Vue",
    "IN_PROGRESS",
    "CLOSED",
    "9007199254740991",
    "HttpOnly",
    "npm test",
    "/docs/json",
  ])
    assert.ok(guide.includes(item), item);
});

test("P7 | interactive docs and the generated OpenAPI document are public", async (t) => {
  const { app } = await inspect(t);
  const statuses = [];
  for (const path of ["/docs", "/docs/", "/docs/json"]) {
    const res = await app.inject(path);
    t.diagnostic(path + " -> " + res.statusCode);
    statuses.push(res.statusCode);
    if (res.statusCode === 200 && path !== "/docs/json")
      assert.match(res.body, /SwaggerUIBundle/);
  }
  assert.deepEqual(statuses, [200, 200, 200]);
});

test("P7 | check generated routes, query and path parameters, auth, schemas and real responses", async (t) => {
  const { app, routes } = await inspect(t);
  const res = await app.inject("/docs/json");
  assert.equal(res.statusCode, 200);
  const spec = res.json<Spec>();
  assert.equal(spec.openapi, "3.0.3");
  const cookieName = process.env.SESSION_COOKIE ?? "mini_tracker_session";
  assert.deepEqual(spec.components.securitySchemes.session, {
    type: "apiKey",
    in: "cookie",
    name: cookieName,
  });
  assert.deepEqual(spec.security, [{ session: [] }]);
  const ops = new Map<string, Operation>();
  const ajv = new Ajv({ nullable: true, allErrors: true });
  // OpenAPI uses "password" as a UI hint. Type and length remain schema constraints.
  ajv.addFormat("password", (value: string) => typeof value === "string");
  const validators = new Map<Schema, ReturnType<typeof ajv.compile>>();
  function validator(schema: Schema) {
    if (!validators.has(schema))
      validators.set(
        schema,
        ajv.compile({ components: spec.components, ...schema }),
      );
    return validators.get(schema)!;
  }
  for (const [path, methods] of Object.entries(spec.paths)) {
    for (const [method, op] of Object.entries(methods)) {
      const key = method.toUpperCase() + " " + path;
      ops.set(key, op);
      assert.deepEqual(
        op.security ?? spec.security,
        routes.get(key) ? [] : [{ session: [] }],
        key,
      );
      const params = op.parameters.filter((x) => x.in === "path");
      assert.deepEqual(
        params.map((x) => "{" + x.name + "}").sort(),
        (path.match(/\{\w+\}/g) ?? []).sort(),
      );
      for (const param of params) {
        assert.equal(param.required, true);
        if (param.name !== "token") {
          assert.equal(param.schema.minimum, 1);
          assert.equal(param.schema.maximum, Number.MAX_SAFE_INTEGER);
        }
      }
      const query: string[] = [];
      if (method === "get") {
        if (/\/issues(\/page)?$/.test(path)) query.push("priority", "status");
        if (/\/page$|\/members$|^\/projects$/.test(path)) {
          query.push("limit", "offset");
          if (!path.endsWith("/comments/page")) query.push("search");
        }
      }
      assert.deepEqual(
        op.parameters
          .filter((x) => x.in === "query")
          .map((x) => x.name)
          .sort(),
        query.sort(),
        key,
      );
      assert.equal(
        !!op.requestBody,
        method === "post" || method === "patch",
        key,
      );
      if (op.requestBody)
        validator(op.requestBody.content["application/json"].schema);
      for (const response of Object.values(op.responses))
        validator(response.content["application/json"].schema);
    }
  }
  assert.deepEqual([...ops.keys()].sort(), [...routes.keys()].sort());
  const checked = new Set<string>();
  let total = 0;
  let cookie = "";
  async function check(
    method: Method,
    path: string,
    status: number,
    body?: object,
    params: Record<string, string | number> = {},
    session = cookie,
  ) {
    const key = method + " " + path;
    const op = ops.get(key)!;
    const url = path.replace(/\{(\w+)\}/g, (_, name) => String(params[name]));
    const reply = await app.inject({
      method,
      url,
      headers: session ? { cookie: session } : {},
      ...(body ? { payload: body } : {}),
    });
    assert.equal(reply.statusCode, status, key);
    const response = op.responses[status];
    assert.ok(response, key + " missing status " + status);
    if (status < 300 && body) {
      const valid = validator(
        op.requestBody!.content["application/json"].schema,
      );
      assert.ok(valid(body), key + " request " + ajv.errorsText(valid.errors));
    }
    const valid = validator(response.content["application/json"].schema);
    const data = reply.json();
    assert.ok(valid(data), key + " response " + ajv.errorsText(valid.errors));
    checked.add(key);
    total++;
    if (status < 300 && /\/auth\/(login|logout|register)$/.test(path)) {
      const header = reply.headers["set-cookie"];
      assert.ok(
        typeof header === "string" &&
          header.startsWith(cookieName + "=") &&
          header.includes("HttpOnly"),
      );
      cookie = header.split(";")[0]!;
    }
    return data;
  }
  await check("GET", "/health", 200);
  await check("GET", "/auth/me", 401);
  const credentials = {
    email: "check@example.test",
    password: randomBytes(20).toString("hex"),
  };
  const { user } = await check("POST", "/auth/register", 201, {
    name: "Owner",
    ...credentials,
  });
  await check("POST", "/auth/logout", 200, {});
  await check("POST", "/auth/login", 200, credentials);
  await check("GET", "/auth/me", 200);
  await check("PATCH", "/auth/profile", 200, { name: "Updated" });
  await check("GET", "/users", 200);
  const project = await check("POST", "/projects", 201, { name: "Project" });
  const p = { id: project.id };
  await check("GET", "/projects", 200);
  await check("GET", "/projects/{id}", 200, undefined, p);
  await check("PATCH", "/projects/{id}", 200, { description: "New" }, p);
  const { token } = await check(
    "POST",
    "/projects/{id}/invitations",
    201,
    {},
    p,
  );
  await check("GET", "/projects/{id}/invitations/active", 200, undefined, p);
  await check("GET", "/invitations/{token}", 200, undefined, { token }, "");
  const owner = cookie;
  const { user: member } = await check("POST", "/auth/register", 201, {
    ...credentials,
    name: "Member",
    email: "member@example.test",
  });
  await check("POST", "/invitations/accept", 200, { token });
  await check("POST", "/invitations/accept", 410, { token });
  await check("PATCH", "/projects/{id}", 403, { name: "Forbidden" }, p);
  cookie = owner;
  await check("GET", "/projects/{id}/invitations/active", 200, undefined, p);
  await check("GET", "/projects/{id}/users", 200, undefined, p);
  await check("GET", "/projects/{id}/members", 200, undefined, p);
  const scoped = "/projects/{projectId}/issues";
  const issue = await check(
    "POST",
    scoped,
    201,
    { title: "Приклад", assignee_id: null },
    { projectId: project.id },
  );
  for (const suffix of ["", "/page", "/statistics"]) {
    await check("GET", scoped + suffix, 200, undefined, {
      projectId: project.id,
    });
    await check("GET", "/issues" + suffix, 422);
  }
  await check("POST", "/issues", 422, { title: "Legacy" });
  const i = { id: issue.id };
  const path = "/issues/{id}";
  await check("GET", path, 200, undefined, i);
  await check("GET", path, 404, undefined, { id: Number.MAX_SAFE_INTEGER });
  await check("PATCH", path, 200, { priority: "high" }, i);
  await check("PATCH", path, 422, { priority: "urgent" }, i);
  await check("PATCH", path + "/status", 200, { status: "CLOSED" }, i);
  await check("PATCH", path + "/status", 409, { status: "OPEN" }, i);
  await check(
    "POST",
    path + "/comments",
    201,
    { author_id: user.id, text: "Гаразд" },
    i,
  );
  await check("GET", path + "/comments", 200, undefined, i);
  await check("GET", path + "/comments/page", 200, undefined, i);
  await check("DELETE", path, 200, undefined, i);
  await check("DELETE", "/projects/{id}/members/{userId}", 200, undefined, {
    ...p,
    userId: member.id,
  });
  await check("DELETE", "/projects/{id}", 200, undefined, p);
  assert.deepEqual([...checked].sort(), [...routes.keys()].sort());
  t.diagnostic(
    checked.size +
      " live operations verified against generated paths. " +
      total +
      " actual responses checked with Ajv.",
  );
});
