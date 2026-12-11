import type { FastifyInstance } from "fastify";
import type { DatabaseSync } from "node:sqlite";
export function userController(app: FastifyInstance, db: DatabaseSync) {
  app.get(
    "/users",
    { schema: { tags: ["Users"], summary: "Тестові користувачі" } },
    async () => db.prepare("SELECT * FROM users ORDER BY id").all(),
  );
}
