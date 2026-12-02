import { buildApp } from "./app";

const app = buildApp();
app.log.level = "info";

try {
  await app.listen({ port: 3000 });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}
