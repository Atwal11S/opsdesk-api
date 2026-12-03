# Comments API contract

A comment is a note added to one incident, such as "Restarted the auth service, monitoring now".

## Comment fields

| Field         | Type                               | Who sets it                             |
| ------------- | ---------------------------------- | --------------------------------------- |
| `id`          | Text (UUID)                        | Server, on create                       |
| `incidentId`  | Text (UUID)                        | Server, from the incident id in the URL |
| `commentText` | Text, trimmed, 1 to 250 characters | Client                                  |
| `createdAt`   | Date and time (ISO 8601 text)      | Server, on create. Never changes        |

## GET /incidents/:id/comments

Lists the comments on one incident.

- **Request body:** none. Any body is ignored.
- **Order:** oldest first, sorted by `createdAt`, so the comments read like a conversation and agents can follow the incident's story.
- **Success:** 200 with an array of comments. An incident with no comments returns 200 with `[]`.
- **Failures, in order:**
  1. 401 not logged in (not implemented yet)
  2. 403 logged in but not allowed (not implemented yet)
  3. 400 the incident id isn't a valid UUID: `{ "error": "Not a valid uuid" }`
  4. 404 no incident with that id: `{ "error": "Incident not found" }`
  5. 500 server error
- **Idempotent:** yes, and safe.

## POST /incidents/:id/comments

Adds a comment to one incident.

- **Request body (what the client sends):**
  - `commentText`: required, trimmed, 1 to 250 characters.
- **Server sets:** `id` (UUID), `incidentId` (from the URL), `createdAt` (current time).
- **Unknown fields:** ignored, including `id`, `incidentId` and `createdAt`.
- **Success:** 201 with the new comment.
- **Failures, in order:**
  1. 401 not logged in (not implemented yet)
  2. 403 logged in but not allowed (not implemented yet)
  3. 400 the incident id isn't a valid UUID: `{ "error": "Not a valid uuid" }`
  4. 400 the body is invalid (not valid JSON, `commentText` missing, empty after trimming, or over 250 characters): `{ "error": "Invalid comment", "details": { "formErrors": [...], "fieldErrors": {...} } }`
  5. 404 no incident with that id: `{ "error": "Incident not found" }`
  6. 500 server error
- **Idempotent:** no. Sending the same request twice creates two comments.
