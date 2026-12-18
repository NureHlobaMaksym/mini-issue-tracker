import Fastify from "fastify";
import { apiDocumentation } from "./api-documentation.js";
import { UserService } from "./modules/users/user.service.js";
import swagger from "@fastify/swagger";
import swaggerUi from "@fastify/swagger-ui";
import { issueController } from "./modules/issues/issue.controller.js";
import { IssueService } from "./modules/issues/issue.service.js";
import { commentController } from "./modules/comments/comment.controller.js";
import { CommentService } from "./modules/comments/comment.service.js";
import { openDatabase } from "./database/database.js";
import { ApiError, validationError } from "./shared/errors/api-error.js";
import { healthController } from "./modules/health/health.controller.js";
import { userController } from "./modules/users/user.controller.js";

export async function createApp(dbPath: string) {
  const app = Fastify({ logger: false, bodyLimit: 32_768 });
  const db = openDatabase(dbPath);
  app.addHook("onClose", async () => {
    db.close();
  });
  await app.register(swagger, {
    transform: apiDocumentation,
    openapi: {
      info: {
        title: "Mini Issue Tracker",
        version: "1.0.0",
        description:
          "ЛР2 · TypeScript API. Базові маршрути ЛР1 та сторінкові розширення для Vue-клієнта.",
      },
    },
  });
  await app.register(swaggerUi, { routePrefix: "/docs" });
  app.addHook("preValidation", async (request) => {
    const route = request.routeOptions.url;
    if (route?.startsWith("/docs")) return;
    const allowed =
      request.method !== "GET"
        ? []
        : route === "/issues"
          ? ["status", "priority"]
          : route === "/issues/page"
            ? ["status", "priority", "search", "limit", "offset"]
            : route === "/issues/:id/comments/page"
              ? ["limit", "offset"]
              : [];
    const seen = new Set<string>();
    for (const [key] of new URL(request.url, "http://localhost").searchParams) {
      if (!allowed.includes(key))
        throw validationError("Невідомий параметр.", `query.${key}`);
      if (seen.has(key))
        throw validationError("Параметр не можна повторювати.", `query.${key}`);
      seen.add(key);
    }
  });
  app.setErrorHandler((error, _request, reply) => {
    if (error instanceof ApiError)
      return reply.status(error.statusCode).send({
        error: {
          code: error.code,
          message: error.message,
          ...(error.field ? { field: error.field } : {}),
        },
      });
    const status = (error as { statusCode?: number }).statusCode;
    if (status === 400 || status === 415 || status === 413)
      return reply.status(422).send({
        error: {
          code: "validation_error",
          message: "Передайте коректний JSON-об’єкт.",
          field: "body",
        },
      });
    app.log.error(error);
    return reply.status(500).send({
      error: {
        code: "internal_error",
        message: "Внутрішня помилка сервера.",
      },
    });
  });
  healthController(app);
  userController(app, new UserService(db));
  const issues = new IssueService(db);
  issueController(app, issues);
  commentController(app, new CommentService(db, issues));
  return app;
}
