import { afterEach, describe, expect, it, vi } from "vitest";
import { buildApp } from "../../app";
import {
  EMAILS_INCIDENT_ID,
  LOGIN_INCIDENT_ID,
  MISSING_INCIDENT_ID,
  SEEDED_LOGIN_COMMENTS,
  UUID_RE,
} from "../../test/fixtures";

afterEach(() => {
  vi.useRealTimers();
});

describe("GET /incidents/:id/comments", () => {
  it("returns 200 with the incident's 2 comments, oldest first", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "GET",
      url: `/incidents/${LOGIN_INCIDENT_ID}/comments`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(SEEDED_LOGIN_COMMENTS);
  });

  it("returns 200 with [] for an incident with no comments", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "GET",
      url: `/incidents/${EMAILS_INCIDENT_ID}/comments`,
    });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual([]);
  });

  it("returns 400 for an id that isn't a UUID", async () => {
    const app = buildApp();

    const response = await app.inject({ method: "GET", url: "/incidents/abc/comments" });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: "Not a valid uuid" });
  });

  it("returns 404 for a valid UUID with no incident", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "GET",
      url: `/incidents/${MISSING_INCIDENT_ID}/comments`,
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ error: "Incident not found" });
  });

  it("sorts comments by time, even when timestamps are formatted differently", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-11-24T09:15:00.500Z"));
    const app = buildApp();

    await app.inject({
      method: "POST",
      url: `/incidents/${LOGIN_INCIDENT_ID}/comments`,
      payload: { commentText: "Paged the on-call engineer" },
    });

    const response = await app.inject({
      method: "GET",
      url: `/incidents/${LOGIN_INCIDENT_ID}/comments`,
    });
    const texts = response.json<{ commentText: string }[]>().map((c) => c.commentText);

    expect(texts).toEqual([
      "Investigating, users see a 502 on /login",
      "Paged the on-call engineer",
      "Restarted the auth service, monitoring now",
    ]);
  });
});

describe("POST /incidents/:id/comments", () => {
  it("returns 201 with a UUID id, the incident's id and the text sent", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "POST",
      url: `/incidents/${LOGIN_INCIDENT_ID}/comments`,
      payload: { commentText: "Rolled back the last deploy" },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json()).toMatchObject({
      id: expect.stringMatching(UUID_RE),
      incidentId: LOGIN_INCIDENT_ID,
      commentText: "Rolled back the last deploy",
    });
  });

  it("ignores id, incidentId and createdAt sent in the body", async () => {
    const app = buildApp();
    const sentId = "11111111-1111-4111-8111-111111111111";
    const sentCreatedAt = "2000-01-01T00:00:00Z";

    const response = await app.inject({
      method: "POST",
      url: `/incidents/${LOGIN_INCIDENT_ID}/comments`,
      payload: {
        commentText: "Rolled back the last deploy",
        id: sentId,
        incidentId: EMAILS_INCIDENT_ID,
        createdAt: sentCreatedAt,
      },
    });

    expect(response.statusCode).toBe(201);
    const body = response.json<{ id: string; incidentId: string; createdAt: string }>();
    expect(body.id).toMatch(UUID_RE);
    expect(body.id).not.toBe(sentId);
    expect(body.incidentId).toBe(LOGIN_INCIDENT_ID);
    expect(body.createdAt).not.toBe(sentCreatedAt);
  });

  it("trims spaces from the text before saving", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "POST",
      url: `/incidents/${LOGIN_INCIDENT_ID}/comments`,
      payload: { commentText: "   Rolled back the last deploy   " },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json<{ commentText: string }>().commentText).toBe(
      "Rolled back the last deploy",
    );
  });

  it.each([
    ["only spaces", { commentText: "     " }],
    ["missing commentText", {}],
    ["251 characters", { commentText: "a".repeat(251) }],
  ])("returns 400 for %s", async (_name, payload) => {
    const app = buildApp();

    const response = await app.inject({
      method: "POST",
      url: `/incidents/${LOGIN_INCIDENT_ID}/comments`,
      payload,
    });

    expect(response.statusCode).toBe(400);
    const body = response.json<{
      error: string;
      details: { formErrors: string[]; fieldErrors: Record<string, string[]> };
    }>();
    expect(body.error).toBe("Invalid comment");
    expect(body.details.formErrors).toEqual([]);
    expect(body.details.fieldErrors).toHaveProperty("commentText");
  });

  it("returns 201 for exactly 250 characters", async () => {
    const app = buildApp();
    const text = "a".repeat(250);

    const response = await app.inject({
      method: "POST",
      url: `/incidents/${LOGIN_INCIDENT_ID}/comments`,
      payload: { commentText: text },
    });

    expect(response.statusCode).toBe(201);
    expect(response.json<{ commentText: string }>().commentText).toBe(text);
  });

  it("returns 400 for an id that isn't a UUID", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "POST",
      url: "/incidents/abc/comments",
      payload: { commentText: "Rolled back the last deploy" },
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({ error: "Not a valid uuid" });
  });

  it("returns 404 for a valid UUID with no incident", async () => {
    const app = buildApp();

    const response = await app.inject({
      method: "POST",
      url: `/incidents/${MISSING_INCIDENT_ID}/comments`,
      payload: { commentText: "Rolled back the last deploy" },
    });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({ error: "Incident not found" });
  });

  it("doesn't save the comment when validation fails", async () => {
    const app = buildApp();

    const createResponse = await app.inject({
      method: "POST",
      url: `/incidents/${LOGIN_INCIDENT_ID}/comments`,
      payload: { commentText: "     " },
    });
    expect(createResponse.statusCode).toBe(400);

    const listResponse = await app.inject({
      method: "GET",
      url: `/incidents/${LOGIN_INCIDENT_ID}/comments`,
    });

    expect(listResponse.statusCode).toBe(200);
    expect(listResponse.json()).toEqual(SEEDED_LOGIN_COMMENTS);
  });

  it("adds the new comment last in GET, after the seeded ones", async () => {
    const app = buildApp();

    const createResponse = await app.inject({
      method: "POST",
      url: `/incidents/${LOGIN_INCIDENT_ID}/comments`,
      payload: { commentText: "Rolled back the last deploy" },
    });
    expect(createResponse.statusCode).toBe(201);
    const created: unknown = createResponse.json();

    const listResponse = await app.inject({
      method: "GET",
      url: `/incidents/${LOGIN_INCIDENT_ID}/comments`,
    });

    expect(listResponse.statusCode).toBe(200);
    expect(listResponse.json()).toEqual([...SEEDED_LOGIN_COMMENTS, created]);
  });
});
