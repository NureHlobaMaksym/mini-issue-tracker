import type { FastifyInstance } from "fastify";
export function healthController(app: FastifyInstance) {
  app.get(
    "/health",
    { schema: { tags: ["Health"], summary: "Перевірка доступності" } },
    async () => ({ status: "ok" }),
  );
}
