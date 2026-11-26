import Fastify from "fastify";
import { incidents } from "./data";

import { z } from "zod";
import type { Incident } from "./types";

const idParamsSchema = z.object({
  id: z.uuid(),
});

const createIncidentSchema = z.object({
  title: z.string().trim().min(1).max(200),
  description: z.string().trim().max(5000).optional(),
  priority: z.enum(["low", "medium", "high"]),
});

const updateIncidentSchema = z
  .strictObject({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(5000).optional(),
    priority: z.enum(["low", "medium", "high"]).optional(),
    status: z.enum(["open", "in_progress", "resolved"]).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
  message: "Send at least one field to update",
  when: (payload) => payload.issues.length === 0,
})

const app = Fastify({ logger: true });

app.get("/health", async () => {
  return { status: "ok" };
});

app.get<{ Params: { id: string } }>(
  "/incidents/:id",
  async (request, reply) => {
    const result = idParamsSchema.safeParse(request.params);
    if (!result.success) {
      return reply.code(400).send({ error: "Not a valid uuid" });
    }
    const matchingIncident = incidents.find((i) => i.id === result.data.id);

    if (!matchingIncident) {
      return reply.code(404).send({ error: "Incident not found" });
    }

    return matchingIncident;
  },
);

app.post("/incidents", async (request, reply) => {
  const result = createIncidentSchema.safeParse(request.body);

  if (!result.success) {
    return reply.code(400).send({
      error: "Invalid incident",
      details: z.flattenError(result.error).fieldErrors,
    });
  }

  const newIncident: Incident = {
    id: crypto.randomUUID(),
    title: result.data.title,
    description: result.data.description,
    priority: result.data.priority,
    createdAt: new Date().toISOString(),
    status: "open",
  };

  incidents.push(newIncident);
  return reply.code(201).send(newIncident);
});

app.patch<{ Params: { id: string } }>(
  "/incidents/:id",
  async (request, reply) => {
    const paramsResult = idParamsSchema.safeParse(request.params);
    if (!paramsResult.success) {
      return reply.code(400).send({ error: "Not a valid uuid" });
    }

    const bodyResult = updateIncidentSchema.safeParse(request.body);
    if (!bodyResult.success) {
      return reply.code(400).send({
        error: "Invalid payload",
        details: z.flattenError(bodyResult.error),
      });
    }
    const matchedIncident = incidents.find(
      (inc) => inc.id === paramsResult.data.id,
    );

    if (!matchedIncident) {
      return reply.code(404).send({ error: "Incident not found" });
    }

    Object.assign(matchedIncident, bodyResult.data);
    return matchedIncident;
  },
);

app.get("/incidents", async () => {
  return incidents;
});

app.delete("/incidents/:id", async (request, reply) => {
  const result = idParamsSchema.safeParse(request.params)

  if(!result.success){
    return reply.code(400).send({error: 'Not a valid uuid'})
  }

  const matchingIncident = incidents.find((inc) => inc.id === result.data.id)
    if (!matchingIncident) {
      return reply.code(404).send({ error: "Incident not found" });
    }

    const findIndex = incidents.findIndex((inc) => inc.id === result.data.id)
    incidents.splice(findIndex, 1)

    return reply.code(204).send()
})

try {
  await app.listen({ port: 3000 });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
