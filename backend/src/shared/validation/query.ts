import { RELATIVE_URL_BASE } from "../constants/url-parsing.js";
import type { FastifyRequest } from "fastify";
import { validationError } from "../errors/api-error.js";
export function validateQuery(
  request: FastifyRequest,
  allowed: readonly string[] = [],
) {
  const seen = new Set<string>();
  for (const [key] of new URL(request.url, RELATIVE_URL_BASE).searchParams) {
    if (!allowed.includes(key))
      throw validationError("Невідомий параметр.", `query.${key}`);
    if (seen.has(key))
      throw validationError("Параметр не можна повторювати.", `query.${key}`);
    seen.add(key);
  }
}
