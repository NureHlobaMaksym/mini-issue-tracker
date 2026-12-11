import type { z } from "zod";
import type { projectSchema } from "../schemas/project.schema.js";
export type ProjectDraft = z.infer<typeof projectSchema>;
