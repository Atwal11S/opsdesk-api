export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export const LOGIN_INCIDENT_ID = "3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90";
export const EMAILS_INCIDENT_ID = "8b1d4f6a-2c3e-4a5b-9d7e-1f2a3b4c5d6e";
export const MISSING_INCIDENT_ID = "00000000-0000-0000-0000-000000000000";

export const SEEDED_LOGIN_COMMENTS = [
  {
    id: "c1a2b3d4-1e2f-4a3b-8c4d-5e6f7a8b9c01",
    incidentId: LOGIN_INCIDENT_ID,
    commentText: "Investigating, users see a 502 on /login",
    createdAt: "2026-11-24T09:15:00Z",
  },
  {
    id: "c1a2b3d4-1e2f-4a3b-8c4d-5e6f7a8b9c02",
    incidentId: LOGIN_INCIDENT_ID,
    commentText: "Restarted the auth service, monitoring now",
    createdAt: "2026-11-24T09:40:00Z",
  },
];
