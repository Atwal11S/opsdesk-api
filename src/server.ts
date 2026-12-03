import { buildApp } from "./app";
import { loadConfig } from "./config";

const config = loadConfig();

const app = buildApp({
  logger: { level: config.LOG_LEVEL },
  corsOrigins: config.CORS_ORIGINS,
});

try {
  await app.listen({ host: config.HOST, port: config.PORT });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
