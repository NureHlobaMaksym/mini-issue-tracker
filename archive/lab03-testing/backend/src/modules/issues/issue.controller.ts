import type { FastifyInstance } from "fastify";
import type { IssueService } from "./issue.service.js";
import { parse, parseId } from "../../shared/validation/parse.js";
import { createIssueSchema } from "./schemas/create-issue.schema.js";
import { updateIssueSchema } from "./schemas/update-issue.schema.js";
import { updateStatusSchema } from "./schemas/update-status.schema.js";
import {
  issuePageQuerySchema,
  issueQuerySchema,
} from "./schemas/issue-query.schema.js";
const metadata = (summary: string) => ({
  schema: { tags: ["Issues"], summary },
});
export function issueController(app: FastifyInstance, service: IssueService) {
  app.post("/issues", metadata("Створити заявку"), async (request, reply) =>
    reply
      .code(201)
      .send(service.create(parse(createIssueSchema, request.body))),
  );
  app.get(
    "/issues",
    metadata("Список заявок за контрактом ЛР1"),
    async (request) =>
      service.list(parse(issueQuerySchema, request.query, "query")).items,
  );
  app.get(
    "/issues/page",
    metadata("Сторінка заявок із загальною кількістю"),
    async (request) =>
      service.list(parse(issuePageQuerySchema, request.query, "query")),
  );
  app.get("/issues/statistics", metadata("Огляд станів заявок"), async () =>
    service.statistics(),
  );
  app.get<{ Params: { id: string } }>(
    "/issues/:id",
    metadata("Деталі заявки"),
    async (request) => service.get(parseId(request.params.id)),
  );
  app.patch<{ Params: { id: string } }>(
    "/issues/:id",
    metadata("Редагування та призначення виконавця"),
    async (request) => {
      const id = parseId(request.params.id);
      const data = parse(updateIssueSchema, request.body);
      return service.update(id, data);
    },
  );
  app.patch<{ Params: { id: string } }>(
    "/issues/:id/status",
    metadata("Змінити статус за матрицею переходів"),
    async (request) => {
      const id = parseId(request.params.id);
      const data = parse(updateStatusSchema, request.body);
      return service.setStatus(id, data.status);
    },
  );
}
