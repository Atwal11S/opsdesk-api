import { z } from "zod";

// Validates the :id in URLs such as /incidents/:id.
export const idParamsSchema = z.object({
  id: z.uuid(),
});
