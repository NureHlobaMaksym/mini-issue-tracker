import type { FastifyInstance } from "fastify";
import type { CommentService } from "./comment.service.js";
import { parse, parseId } from "../../shared/validation/parse.js";
import { createCommentSchema } from "./schemas/create-comment.schema.js";
import { pageQuerySchema } from "../issues/schemas/issue-query.schema.js";
export function commentController(
  app: FastifyInstance,
  service: CommentService,
) {
  app.post<{ Params: { id: string } }>(
    "/issues/:id/comments",
    { schema: { tags: ["Comments"], summary: "Додати коментар" } },
    async (request, reply) => {
      const id = parseId(request.params.id);
      const data = parse(createCommentSchema, request.body);
      return reply.code(201).send(service.create(id, data));
    },
  );
  app.get<{ Params: { id: string } }>(
    "/issues/:id/comments",
    { schema: { tags: ["Comments"], summary: "Коментарі за контрактом ЛР1" } },
    async (request) => service.list(parseId(request.params.id)).items,
  );
  app.get<{ Params: { id: string } }>(
    "/issues/:id/comments/page",
    { schema: { tags: ["Comments"], summary: "Сторінка коментарів" } },
    async (request) => {
      const id = parseId(request.params.id);
      const query = parse(pageQuerySchema, request.query, "query");
      return service.list(id, query.limit, query.offset);
    },
  );
}
