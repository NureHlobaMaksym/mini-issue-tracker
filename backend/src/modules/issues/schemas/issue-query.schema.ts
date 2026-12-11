import { PAGINATION } from "../../../shared/constants/pagination.js";
import { FIELD_LIMITS } from "../../../shared/constants/field-limits.js";
import { z } from "zod";
import { ISSUE_STATUSES } from "../constants/issue-statuses.js";
import { ISSUE_PRIORITIES } from "../constants/issue-priorities.js";
const integerQuery = (min: number, max: number) =>
  z
    .string()
    .regex(/^\d+$/)
    .transform(Number)
    .refine((n) => Number.isSafeInteger(n) && n >= min && n <= max);
export const issueQuerySchema = z.strictObject({
  status: z.enum(ISSUE_STATUSES).optional(),
  priority: z.enum(ISSUE_PRIORITIES).optional(),
});
export const pageQuerySchema = z.strictObject({
  limit: integerQuery(1, PAGINATION.maxLimit).default(PAGINATION.defaultLimit),
  offset: integerQuery(0, Number.MAX_SAFE_INTEGER).default(
    PAGINATION.initialOffset,
  ),
});
export const issuePageQuerySchema = issueQuerySchema.extend({
  ...pageQuerySchema.shape,
  search: z.string().max(FIELD_LIMITS.search).optional(),
});
