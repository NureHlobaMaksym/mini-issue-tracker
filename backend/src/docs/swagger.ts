import { createReadStream } from "node:fs";
import { createRequire } from "node:module";
import type { FastifyInstance } from "fastify";
import { openapi } from "./openapi.js";

const resolve = createRequire(import.meta.url).resolve;

export function registerDocs(server: FastifyInstance, cookieName: string) {
  const specification = openapi(cookieName);
  server.get("/docs/json", async () => specification);
  for (const [name, type] of [
    ["swagger-ui.css", "text/css"],
    ["swagger-ui-bundle.js", "application/javascript"],
  ] as const) {
    const file = resolve("swagger-ui-dist/" + name);
    server.get("/docs/" + name, (_request, reply) =>
      reply.type(type).send(createReadStream(file)),
    );
  }
  for (const path of ["/docs", "/docs/"]) {
    // Relative URLs work both directly and through Vite's /api proxy.
    const base = path.endsWith("/") ? "./" : "./docs/";
    server.get(path, (_request, reply) =>
      reply.type("text/html; charset=utf-8").send(
        `<!doctype html><html lang="uk"><head><meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1">
      <title>Mini Issue Tracker · Swagger UI</title>
      <link rel="stylesheet" href="${base}swagger-ui.css"></head>
      <body><div id="swagger-ui"></div>
      <script src="${base}swagger-ui-bundle.js"></script>
      <script>SwaggerUIBundle({url:"${base}json",dom_id:"#swagger-ui",validatorUrl:null,withCredentials:true})</script>
      </body></html>`,
      ),
    );
  }
}
