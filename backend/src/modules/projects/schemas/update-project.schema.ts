import { z } from "zod";
import { projectSchema } from "./project.schema.js";
export const updateProjectSchema = z
  .strictObject({
    name: projectSchema.shape.name.optional(),
    description: projectSchema.shape.description.removeDefault().optional(),
  })
  .refine(
    (value) => Object.keys(value).length > 0,
    "Передайте хоча б одне поле.",
  );
