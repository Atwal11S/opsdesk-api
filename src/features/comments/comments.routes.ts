import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { idParamsSchema } from "../../shared/schemas";
import type { Store } from "../../store";
import type { Comment } from "./comment.types";
import { createCommentSchema } from "./comments.schemas";

type Options = {
  store: Store;
};

export const commentRoutes: FastifyPluginAsync<Options> = async (app, { store }) => {
  app.get("/incidents/:id/comments", async (request, reply) => {
    const paramsResult = idParamsSchema.safeParse(request.params);
    if (!paramsResult.success) {
      return reply.code(400).send({ error: "Not a valid uuid" });
    }

    const incident = store.incidents.find((inc) => inc.id === paramsResult.data.id);
    if (!incident) {
      return reply.code(404).send({ error: "Incident not found" });
    }

    // Oldest first. Compare as times, not text: timestamp formats can differ.
    return store.comments
      .filter((comment) => comment.incidentId === incident.id)
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));
  });

  app.post("/incidents/:id/comments", async (request, reply) => {
    const paramsResult = idParamsSchema.safeParse(request.params);
    if (!paramsResult.success) {
      return reply.code(400).send({ error: "Not a valid uuid" });
    }

    const bodyResult = createCommentSchema.safeParse(request.body);
    if (!bodyResult.success) {
      return reply.code(400).send({
        error: "Invalid comment",
        details: z.flattenError(bodyResult.error),
      });
    }

    const incident = store.incidents.find((inc) => inc.id === paramsResult.data.id);
    if (!incident) {
      return reply.code(404).send({ error: "Incident not found" });
    }

    const comment: Comment = {
      id: crypto.randomUUID(),
      incidentId: incident.id,
      commentText: bodyResult.data.commentText,
      createdAt: new Date().toISOString(),
    };

    store.comments.push(comment);
    return reply.code(201).send(comment);
  });
};
