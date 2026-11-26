import Fastify from "fastify"
import { incidents } from "./data"
;

import { z } from "zod";

const idParamsSchema = z.object({
  id: z.uuid(),
});

const app = Fastify({ logger: true });

app.get("/health", async () => {
  return { status: "ok" }
});

app.get<{Params: {id: string}}>("/incidents/:id", async (request, reply) => {
  const result = idParamsSchema.safeParse(request.params);

if (!result.success) {
  return reply.code(400).send({ error: "Not a valid uuid" });
}
    const matchingIncident = incidents.find((i) => i.id === result.data.id)


if (!matchingIncident) {
  return reply.code(404).send({ error: "Incident not found" })
}


  return matchingIncident
})

app.get("/incidents", async () => {
  return incidents
})

try {
  await app.listen({ port: 3000 })
} catch (error) {
  app.log.error(error)
  process.exit(1)
}