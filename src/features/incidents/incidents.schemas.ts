import { z } from "zod";

const titleSchema = z.string().trim().min(1).max(200);
const descriptionSchema = z.string().trim().max(5000);
const prioritySchema = z.enum(["low", "medium", "high"]);
const statusSchema = z.enum(["open", "in_progress", "resolved"]);

// POST: unknown fields are ignored (z.object drops them).
export const createIncidentSchema = z.object({
  title: titleSchema,
  description: descriptionSchema.optional(),
  priority: prioritySchema,
});

// PATCH: every field is optional, at least one is required, and unknown fields are rejected.
export const updateIncidentSchema = z
  .strictObject({
    title: titleSchema.optional(),
    description: descriptionSchema.optional(),
    priority: prioritySchema.optional(),
    status: statusSchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    error: "Send at least one field to update",
    when: (payload) => payload.issues.length === 0,
  });
