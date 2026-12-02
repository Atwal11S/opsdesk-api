import Fastify from "fastify";
import { z } from "zod";
import { incidents as seedIncidents } from "./data";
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
  });

type BuildAppOptions = {
  logger?: boolean;
};

export function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({ logger: options.logger ?? false });

  // Each app gets its own copy of the seed data, so tests can't affect each other.
  const incidents: Incident[] = structuredClone(seedIncidents);

  app.get("/health", async () => {
    return { status: "ok" };
  });

  app.get("/incidents", async () => {
    return incidents;
  });

  app.get("/incidents/:id", async (request, reply) => {
    const paramsResult = idParamsSchema.safeParse(request.params);
    if (!paramsResult.success) {
      return reply.code(400).send({ error: "Not a valid uuid" });
    }

    const incident = incidents.find((inc) => inc.id === paramsResult.data.id);
    if (!incident) {
      return reply.code(404).send({ error: "Incident not found" });
    }

    return incident;
  });

  app.post("/incidents", async (request, reply) => {
    const bodyResult = createIncidentSchema.safeParse(request.body);
    if (!bodyResult.success) {
      return reply.code(400).send({
        error: "Invalid incident",
        details: z.flattenError(bodyResult.error),
      });
    }

    const newIncident: Incident = {
      id: crypto.randomUUID(),
      title: bodyResult.data.title,
      description: bodyResult.data.description,
      priority: bodyResult.data.priority,
      status: "open",
      createdAt: new Date().toISOString(),
    };

    incidents.push(newIncident);
    return reply.code(201).send(newIncident);
  });

  app.patch("/incidents/:id", async (request, reply) => {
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

    const incident = incidents.find((inc) => inc.id === paramsResult.data.id);
    if (!incident) {
      return reply.code(404).send({ error: "Incident not found" });
    }

    Object.assign(incident, bodyResult.data);
    return incident;
  });

  app.delete("/incidents/:id", async (request, reply) => {
    const paramsResult = idParamsSchema.safeParse(request.params);
    if (!paramsResult.success) {
      return reply.code(400).send({ error: "Not a valid uuid" });
    }

    const index = incidents.findIndex((inc) => inc.id === paramsResult.data.id);
    if (index === -1) {
      return reply.code(404).send({ error: "Incident not found" });
    }

    request.log.info({ incidentId: paramsResult.data.id }, "Deleting incident");
    incidents.splice(index, 1);
    return reply.code(204).send();
  });

  return app;
}