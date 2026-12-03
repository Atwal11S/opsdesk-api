import { z } from "zod";

// Unknown fields, including id, incidentId and createdAt, are ignored (z.object drops them).
export const createCommentSchema = z.object({
  commentText: z.string().trim().min(1).max(250),
});
