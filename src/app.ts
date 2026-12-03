import cors from "@fastify/cors";
import Fastify, { type FastifyServerOptions } from "fastify";
import { commentRoutes } from "./features/comments/comments.routes";
import { healthRoutes } from "./features/health/health.routes";
import { incidentRoutes } from "./features/incidents/incidents.routes";
import { createStore } from "./store";

type BuildAppOptions = {
  logger?: FastifyServerOptions["logger"];
  corsOrigins?: string[];
};

export function buildApp(options: BuildAppOptions = {}) {
  const app = Fastify({ logger: options.logger ?? false });
  const store = createStore();

  void app.register(cors, {
    origin: options.corsOrigins ?? [],
    methods: ["GET", "POST", "PATCH", "DELETE"],
  });

  void app.register(healthRoutes);
  void app.register(incidentRoutes, { store });
  void app.register(commentRoutes, { store });

  return app;
}
