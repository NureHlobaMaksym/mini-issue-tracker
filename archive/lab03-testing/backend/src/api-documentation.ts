import type { SwaggerTransform } from "@fastify/swagger";
import { z } from "zod";
import { createIssueSchema } from "./modules/issues/schemas/create-issue.schema.js";
import { updateIssueSchema } from "./modules/issues/schemas/update-issue.schema.js";
import { updateStatusSchema } from "./modules/issues/schemas/update-status.schema.js";
import { createCommentSchema } from "./modules/comments/schemas/create-comment.schema.js";

// Documentation-only transformation: runtime validation stays strict and never coerces input.
export const apiDocumentation: SwaggerTransform = ({ schema, url, route }) => {
  const bodies: Record<string, z.ZodType> = {
    "POST /issues": createIssueSchema,
    "PATCH /issues/:id": updateIssueSchema,
    "PATCH /issues/:id/status": updateStatusSchema,
    "POST /issues/:id/comments": createCommentSchema,
  };
  const body = bodies[`${route.method} ${url}`];
  const result = { ...schema };
  if (body)
    result.body = z.toJSONSchema(body, {
      target: "draft-7",
      io: "input",
      unrepresentable: "any",
    });
  if (url.includes(":id"))
    result.params = {
      type: "object",
      required: ["id"],
      properties: {
        id: {
          type: "string",
          pattern: "^[0-9]+$",
          description: "Додатне ціле число",
        },
      },
    };
  if (route.method === "GET" && (url === "/issues" || url.endsWith("/page"))) {
    const properties: Record<string, unknown> = {};
    if (url === "/issues" || url === "/issues/page") {
      properties.status = {
        type: "string",
        enum: ["OPEN", "IN_PROGRESS", "CLOSED"],
      };
      properties.priority = { type: "string", enum: ["low", "medium", "high"] };
    }
    if (url.endsWith("/page")) {
      properties.limit = {
        type: "integer",
        minimum: 1,
        maximum: 100,
        default: 20,
      };
      properties.offset = { type: "integer", minimum: 0, default: 0 };
      if (url === "/issues/page")
        properties.search = { type: "string", maxLength: 120 };
    }
    result.querystring = {
      type: "object",
      properties,
      additionalProperties: false,
    };
  }
  return { schema: result, url };
};
