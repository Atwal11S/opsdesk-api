OpsDesk API
What it is

OpsDesk is an incident and customer-support management platform. Support teams use it to log problems, track them through to resolution, and later get AI help summarising and answering them.

This repository is the backend: a REST API, built with Node.js, TypeScript and Fastify, for creating, viewing, updating and deleting incidents.

How to run it

You need Node.js 20 or later.

npm install
npm run dev

The server starts at http://localhost:3000 and restarts automatically when a file is saved. Check it's running with GET /health.

GET requests can be tried in a browser. POST, PATCH and DELETE need an API client such as Bruno or Postman.

Endpoints
Method and URL	What it does	Success
GET /health	Confirms the server is running	200
GET /incidents	Lists all incidents	200, an array (empty if there are none)
GET /incidents/:id	Returns one incident	200, the incident
POST /incidents	Creates an incident	201, the new incident
PATCH /incidents/:id	Changes some fields of an incident	200, the updated incident
DELETE /incidents/:id	Deletes an incident	204, no body

An incident has an id, title, optional description, priority (low, medium or high), status (open, in_progress or resolved) and createdAt.

Design decisions

The server sets id, status and createdAt, never the client. Anything sent by a client can be edited by a user, so it can't be trusted. If clients chose ids, two could pick the same one at the same moment. If they set createdAt, incidents could be backdated. If they set the starting status, an incident could be created already marked resolved, and nobody would see it.

All input is validated with Zod before it's used. Every id in a URL and every request body is checked against a schema first. Only the checked data (result.data) is used after that, never the raw request. Validation also runs before any search, so a malformed id never reaches the data layer. Once that layer is a database, a bad id could otherwise cause a database error and a misleading 500.

A malformed id gets 400; a missing incident gets 404. /incidents/abc can never succeed, because abc isn't a UUID, so it's a bad request. A valid UUID that matches nothing is a correct request for something that doesn't exist. Keeping these separate tells the frontend whether the bug is in its own code (400) or the incident has genuinely gone (404).

Ids are UUIDs, not 1, 2, 3. UUIDs can be generated anywhere without checking which numbers are taken, and they can't be guessed. With counting ids, anyone could try /incidents/43 to discover that incident 43 exists.

Every validation error says which field failed. A 400 response includes the fields that broke a rule and why, so the frontend can show each error next to the right input.

POST ignores unknown fields; PATCH rejects them. On create, extra fields are dropped and the incident is built field by field from checked data, so a client can't set status or id (mass assignment). On update, sending id or createdAt is almost certainly a client bug, so it's rejected with a 400 rather than silently ignored.

PATCH validates everything before changing anything. If one field is invalid, nothing is changed. An incident is never left half-updated.

DELETE returns 204 with no body. The client already knows which incident it deleted, so there's nothing useful to send back. Deleting the same incident twice returns 404 the second time, but the end state is the same, so a delete that may have failed can safely be retried.

Known limitations
Data is lost on restart. Incidents are held in memory, so every restart or deploy wipes them. Next: PostgreSQL.
No authentication. Anyone can create, change or delete any incident. The 401 and 403 responses in the API contract aren't implemented yet. Next: login and role-based permissions (Admin, Manager, Support Agent).
No organisation separation. Every user would see every incident. Next: each incident belongs to an organisation, and users only see their own.
No automated tests. Every route has been tested by hand, but nothing checks automatically that a change hasn't broken something.
No pagination. GET /incidents returns every incident at once, which will be slow with thousands of them.
No protection against concurrent edits. Once data is in a database, two people editing the same incident at once could overwrite each other's changes.