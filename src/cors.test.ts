import { describe, expect, it } from "vitest";
import { buildApp } from "./app";

const FRONTEND = "http://localhost:5173";

describe("CORS", () => {
  it("allows the frontend's origin", async () => {
    const app = buildApp({ corsOrigins: [FRONTEND] });

    const response = await app.inject({
      method: "GET",
      url: "/incidents",
      headers: { origin: FRONTEND },
    });

    expect(response.statusCode).toBe(200);
    expect(response.headers["access-control-allow-origin"]).toBe(FRONTEND);
  });

  it("answers the preflight for a JSON POST from the frontend", async () => {
    const app = buildApp({ corsOrigins: [FRONTEND] });

    const response = await app.inject({
      method: "OPTIONS",
      url: "/incidents",
      headers: {
        origin: FRONTEND,
        "access-control-request-method": "POST",
        "access-control-request-headers": "content-type",
      },
    });

    expect(response.statusCode).toBe(204);
    expect(response.headers["access-control-allow-origin"]).toBe(FRONTEND);
    expect(response.headers["access-control-allow-methods"]).toContain("POST");
  });

  it("gives no permission to any other origin", async () => {
    const app = buildApp({ corsOrigins: [FRONTEND] });

    const response = await app.inject({
      method: "GET",
      url: "/incidents",
      headers: { origin: "https://evil-site.com" },
    });

    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
