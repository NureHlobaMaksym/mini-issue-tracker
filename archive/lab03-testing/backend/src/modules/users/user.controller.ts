import type { FastifyInstance } from "fastify";
import type { UserService } from "./user.service.js";
export function userController(app: FastifyInstance, service: UserService) {
  app.get(
    "/users",
    { schema: { tags: ["Users"], summary: "Тестові користувачі" } },
    async () => service.list(),
  );
}
