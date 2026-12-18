import { z } from "zod";
import { ISSUE_STATUSES } from "../constants/issue-statuses.js";
export const updateStatusSchema = z.strictObject({
  status: z.enum(ISSUE_STATUSES),
});
