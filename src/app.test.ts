import { describe, expect, it } from "vitest";
import { buildApp } from "./app";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Ids from the seed data in src/data.ts
const LOGIN_INCIDENT_ID = "3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90";
const MISSING_INCIDENT_ID = "00000000-0000-0000-0000-000000000000";

describe("GET /health", () => {
  it("returns 200 and status ok", async () => {
    const app = buildApp();

    const response = await app.inject({ method: "GET", url: "/health" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok" });
  });
});

describe("GET /incidents/:id", () => {
  it("returns 200 with the incident", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "GET",
      url: `/incidents/${LOGIN_INCIDENT_ID}`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      id: LOGIN_INCIDENT_ID,
      title: "Login page down",
      priority: "high",
      status: "open",
      createdAt: "2026-11-24T09:00:00Z",
    });
  });

  it("returns 400 for an id that isn't a UUID", async () => {
    const app = buildApp();

    const response = await app.inject({ method: "GET", url: "/incidents/abc" });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: "Not a valid uuid" });
  });

  it("returns 404 for a valid UUID with no incident", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "GET",
      url: `/incidents/${MISSING_INCIDENT_ID}`,
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ error: "Incident not found" });
  });
});

describe("POST /incidents", () => {
  it("returns 201 with a UUID id, status open, and the title and priority sent", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "POST",
      url: "/incidents",
      payload: { title: "Login page down", priority: "high" },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({
      id: expect.stringMatching(UUID_RE),
      title: "Login page down",
      priority: "high",
      status: "open",
    });
  });

  it("returns 400 when the title is missing", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "POST",
      url: "/incidents",
      payload: { priority: "high" },
    });

    expect(response.statusCode).toBe(400);
    const body = response.json();
    expect(body.error).toBe("Invalid incident");
    expect(body.details.formErrors).toEqual([]);
    expect(body.details.fieldErrors).toHaveProperty("title");
  });

  it('returns 400 when "priority" is "urgent"', async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "POST",
      url: "/incidents",
      payload: { title: "Login page down", priority: "urgent" },
    });

    expect(response.statusCode).toBe(400);
    const body = response.json();
    expect(body.error).toBe("Invalid incident");
    expect(body.details.formErrors).toEqual([]);
    expect(body.details.fieldErrors).toHaveProperty("priority");
  });

  it('ignores "status": "resolved" and creates the incident as open', async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "POST",
      url: "/incidents",
      payload: { title: "Login page down", priority: "high", status: "resolved" },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json().status).toBe("open");
  });

  it("trims spaces from the title before saving", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "POST",
      url: "/incidents",
      payload: { title: "   Login page down   ", priority: "high" },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json().title).toBe("Login page down");
  });

  it("saves the description that was sent", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "POST",
      url: "/incidents",
      payload: {
        title: "Login page down",
        priority: "high",
        description: "Users see a blank page after login",
      },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json().description).toBe(
      "Users see a blank page after login",
    );
  });

  it("ignores fields that aren't in the contract", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "POST",
      url: "/incidents",
      payload: { title: "Login page down", priority: "high", isAdmin: true },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).not.toHaveProperty("isAdmin");
  });

  it("doesn't save the incident when validation fails", async () => {
    const app = buildApp();

    const createResponse = await app.inject({
      method: "POST",
      url: "/incidents",
      payload: { priority: "high" },
    });
    expect(createResponse.statusCode).toBe(400);

    const listResponse = await app.inject({ method: "GET", url: "/incidents" });

    expect(listResponse.json()).toHaveLength(2);
  });

  it("adds the new incident to GET /incidents", async () => {
    const app = buildApp();

    const createResponse = await app.inject({
      method: "POST",
      url: "/incidents",
      payload: { title: "Login page down", priority: "high" },
    });
    const created = createResponse.json();

    const listResponse = await app.inject({ method: "GET", url: "/incidents" });
    const list = listResponse.json();

    expect(list).toHaveLength(3);
    expect(list).toContainEqual(created);
  });
});

describe("PATCH /incidents/:id", () => {
  it("returns 200 with the updated incident", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "PATCH",
      url: `/incidents/${LOGIN_INCIDENT_ID}`,
      payload: { status: "resolved" },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({
      id: LOGIN_INCIDENT_ID,
      title: "Login page down",
      priority: "high",
      status: "resolved",
      createdAt: "2026-11-24T09:00:00Z",
    });
  });

  it("trims spaces from the title before saving", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "PATCH",
      url: `/incidents/${LOGIN_INCIDENT_ID}`,
      payload: { title: "   Login page down   " },
    });

    expect(response.statusCode).toBe(200);
    expect(response.json().title).toBe("Login page down");
  });

  it("returns 400 for an empty body", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "PATCH",
      url: `/incidents/${LOGIN_INCIDENT_ID}`,
      payload: {},
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().details.formErrors).toEqual([
      "Send at least one field to update",
    ]);
  });

  it("returns 400 when the body includes an id", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "PATCH",
      url: `/incidents/${LOGIN_INCIDENT_ID}`,
      payload: { status: "resolved", id: MISSING_INCIDENT_ID },
    });

    expect(response.statusCode).toBe(400);
    const body = response.json();
    expect(body.details.formErrors).toHaveLength(1);
    expect(body.details.formErrors[0]).toContain("id");
  });

  it("returns 400 for an empty title", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "PATCH",
      url: `/incidents/${LOGIN_INCIDENT_ID}`,
      payload: { title: "" },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json().details.fieldErrors).toHaveProperty("title");
  });

  it("returns 400 for an id that isn't a UUID", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "PATCH",
      url: "/incidents/abc",
      payload: { status: "resolved" },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: "Not a valid uuid" });
  });

  it("returns 404 for a valid UUID with no incident", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "PATCH",
      url: `/incidents/${MISSING_INCIDENT_ID}`,
      payload: { status: "resolved" },
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ error: "Incident not found" });
  });

  it("saves the change, so GET on the same incident shows it", async () => {
    const app = buildApp();

    await app.inject({
      method: "PATCH",
      url: `/incidents/${LOGIN_INCIDENT_ID}`,
      payload: { status: "resolved" },
    });

    const getResponse = await app.inject({
      method: "GET",
      url: `/incidents/${LOGIN_INCIDENT_ID}`,
    });

    expect(getResponse.statusCode).toBe(200);
    expect(getResponse.json().status).toBe("resolved");
  });
});

describe("DELETE /incidents/:id", () => {
  it("returns 204 with an empty body", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "DELETE",
      url: `/incidents/${LOGIN_INCIDENT_ID}`,
    });

    expect(response.statusCode).toBe(204);
    expect(response.body).toBe("");
  });

  it("returns 404 when the same incident is deleted twice", async () => {
    const app = buildApp();

    await app.inject({ method: "DELETE", url: `/incidents/${LOGIN_INCIDENT_ID}` });
    const secondResponse = await app.inject({
      method: "DELETE",
      url: `/incidents/${LOGIN_INCIDENT_ID}`,
    });

    expect(secondResponse.statusCode).toBe(404);
    expect(secondResponse.json()).toEqual({ error: "Incident not found" });
  });

  it("returns 400 for an id that isn't a UUID", async () => {
    const app = buildApp();

    const response = await app.inject({ method: "DELETE", url: "/incidents/abc" });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: "Not a valid uuid" });
  });

  it("removes only that incident from GET /incidents", async () => {
    const app = buildApp();

    await app.inject({ method: "DELETE", url: `/incidents/${LOGIN_INCIDENT_ID}` });

    const listResponse = await app.inject({ method: "GET", url: "/incidents" });
    const ids = listResponse.json().map((incident: { id: string }) => incident.id);

    expect(ids).toHaveLength(1);
    expect(ids).not.toContain(LOGIN_INCIDENT_ID);
  });
});