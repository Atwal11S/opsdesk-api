import { seedComments, seedIncidents } from "./data/seed";
import type { Comment } from "./features/comments/comment.types";
import type { Incident } from "./features/incidents/incident.types";

export type Store = {
  incidents: Incident[];
  comments: Comment[];
};

// Each call returns a fresh copy of the seed data, so every app (and every test) starts the same.
export function createStore(): Store {
  return structuredClone({ incidents: seedIncidents, comments: seedComments });
}
