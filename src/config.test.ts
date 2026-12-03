import { describe, expect, it } from "vitest";
import { loadConfig } from "./config";

describe("loadConfig", () => {
  it("uses sensible defaults when nothing is set", () => {
    const config = loadConfig({});

    expect(config).toEqual({
      NODE_ENV: "development",
      HOST: "localhost",
      PORT: 3000,
      LOG_LEVEL: "info",
      CORS_ORIGINS: ["http://localhost:5173"],
    });
  });

  it("reads and converts values from the environment", () => {
    const config = loadConfig({
      PORT: "8080",
      CORS_ORIGINS: "https://app.opsdesk.com, http://localhost:5173",
    });

    expect(config.PORT).toBe(8080);
    expect(config.CORS_ORIGINS).toEqual(["https://app.opsdesk.com", "http://localhost:5173"]);
  });

  it("refuses to start with an invalid value", () => {
    expect(() => loadConfig({ PORT: "not-a-number" })).toThrow("Invalid environment variables");
  });

  it("refuses an origin that isn't a URL", () => {
    expect(() => loadConfig({ CORS_ORIGINS: "app.opsdesk.com" })).toThrow(
      "Invalid environment variables",
    );
  });
});
