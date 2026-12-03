import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { idParamsSchema } from "../../shared/schemas";
import type { Store } from "../../store";
import type { Incident } from "./incident.types";
import { createIncidentSchema, updateIncidentSchema } from "./incidents.schemas";

type Options = {
  store: Store;
};

export const incidentRoutes: FastifyPluginAsync<Options> = async (app, { store }) => {
  app.get("/incidents", async () => {
    return store.incidents;
  });

  app.get("/incidents/:id", async (request, reply) => {
    const paramsResult = idParamsSchema.safeParse(request.params);
    if (!paramsResult.success) {
      return reply.code(400).send({ error: "Not a valid uuid" });
    }

    const incident = store.incidents.find((inc) => inc.id === paramsResult.data.id);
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

    store.incidents.push(newIncident);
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
        error: "Invalid incident",
        details: z.flattenError(bodyResult.error),
      });
    }

    const incident = store.incidents.find((inc) => inc.id === paramsResult.data.id);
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

    const index = store.incidents.findIndex((inc) => inc.id === paramsResult.data.id);
    if (index === -1) {
      return reply.code(404).send({ error: "Incident not found" });
    }

    request.log.info({ incidentId: paramsResult.data.id }, "Deleting incident");
    store.incidents.splice(index, 1);
    return reply.code(204).send();
  });
};
