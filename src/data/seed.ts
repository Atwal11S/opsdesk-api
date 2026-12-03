import type { Comment } from "../features/comments/comment.types";
import type { Incident } from "../features/incidents/incident.types";

export const seedIncidents: Incident[] = [
  {
    id: "3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90",
    title: "Login page down",
    priority: "high",
    status: "open",
    createdAt: "2026-11-24T09:00:00Z",
  },
  {
    id: "8b1d4f6a-2c3e-4a5b-9d7e-1f2a3b4c5d6e",
    title: "Emails not sending",
    description: "Password reset emails never arrive",
    priority: "medium",
    status: "in_progress",
    createdAt: "2026-11-24T10:30:00Z",
  },
];

export const seedComments: Comment[] = [
  {
    id: "c1a2b3d4-1e2f-4a3b-8c4d-5e6f7a8b9c01",
    incidentId: "3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90",
    commentText: "Investigating, users see a 502 on /login",
    createdAt: "2026-11-24T09:15:00Z",
  },
  {
    id: "c1a2b3d4-1e2f-4a3b-8c4d-5e6f7a8b9c02",
    incidentId: "3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90",
    commentText: "Restarted the auth service, monitoring now",
    createdAt: "2026-11-24T09:40:00Z",
  },
];
