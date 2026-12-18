import { z } from "zod";
import { validationError } from "../errors/api-error.js";
export function parse<T>(
  schema: z.ZodType<T>,
  value: unknown,
  prefix = "body",
): T {
  const result = schema.safeParse(value);
  if (!result.success) {
    const issue = result.error.issues[0]!;
    const key =
      issue.code === "unrecognized_keys" ? issue.keys[0] : issue.path.join(".");
    throw validationError(issue.message, key ? `${prefix}.${key}` : prefix);
  }
  return result.data;
}
export function parseId(value: string): number {
  const id = Number(value);
  if (!/^[0-9]+$/.test(value) || !Number.isSafeInteger(id) || id <= 0)
    throw validationError("ID має бути додатним цілим числом.", "path.id");
  return id;
}
