# OpsDesk API

The backend for OpsDesk, an incident and customer-support management platform. A REST API built with Node.js, TypeScript, Fastify and Zod, tested with Vitest.

The frontend lives in a separate repository, `opsdesk-web`.

## Requirements

- Node.js 22.9 or later (the version is pinned in `.nvmrc`)

## Getting started

```bash
npm install
cp .env.example .env   # optional: every setting has a default
npm run dev
```

The API runs at http://localhost:3000. Check it with `GET /health`.

## Scripts

| Command              | What it does                                                 |
| -------------------- | ------------------------------------------------------------ |
| `npm run dev`        | Start the server, restarting on every save                   |
| `npm test`           | Run the test suite once                                      |
| `npm run test:watch` | Rerun the tests on every save                                |
| `npm run typecheck`  | Check the TypeScript types                                   |
| `npm run lint`       | Check the code with ESLint (`lint:fix` fixes what it can)    |
| `npm run format`     | Format every file with Prettier (`format:check` only checks) |
| `npm run check`      | Run all of the above. Must pass before every commit          |

## Configuration

Settings come from environment variables, validated at startup in `src/config.ts`. If one is invalid, the server refuses to start and says which.

| Variable       | Default                 | Meaning                                                         |
| -------------- | ----------------------- | --------------------------------------------------------------- |
| `NODE_ENV`     | `development`           | `development`, `test` or `production`                           |
| `HOST`         | `localhost`             | Address the server listens on                                   |
| `PORT`         | `3000`                  | Port the server listens on                                      |
| `LOG_LEVEL`    | `info`                  | `fatal`, `error`, `warn`, `info`, `debug`, `trace` or `silent`  |
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated websites allowed to call the API from a browser |

## Project structure

```
src/
├── app.ts                  buildApp(): creates the app and registers each feature
├── server.ts               loads the config and starts the server
├── config.ts               environment variables, validated with Zod
├── store.ts                in-memory data, copied fresh for each app
├── data/seed.ts            starting data
├── shared/schemas.ts       schemas used by several features
├── test/fixtures.ts        ids and data shared by the tests
└── features/
    ├── health/             GET /health
    ├── incidents/          routes, schemas, types and tests for incidents
    └── comments/           routes, schemas, types and tests for comments
```

Code is grouped by **feature**, not by kind of file: everything about comments lives in `features/comments/`. Each feature is a Fastify plugin registered in `app.ts`.

## API

- Incidents: `GET /incidents`, `GET /incidents/:id`, `POST /incidents`, `PATCH /incidents/:id`, `DELETE /incidents/:id`
- Comments: `GET /incidents/:id/comments`, `POST /incidents/:id/comments`

Full contracts are in `openapi.yml` and `docs/`. Example requests for [Bruno](https://www.usebruno.com/) are in `OpsDesk/`.

## Design decisions

- **The server sets `id`, `createdAt` and the starting `status`.** Anything a client sends can be edited by a user, so it can't be trusted.
- **All input is validated with Zod before it's used,** and only the checked data (`result.data`) is used afterwards. Records are built field by field, never by copying the request body.
- **Checks run in a fixed order:** the id's shape (400), the body (400), then whether the record exists (404). Nothing changes until every check has passed.
- **A malformed id gets 400; a missing record gets 404,** so the frontend can tell a bug in its own code from a record that's gone.
- **CORS allows only listed origins.** Nothing is allowed by default.
- **Ids are UUIDs, not 1, 2, 3.** They can be generated anywhere without checking which numbers are taken, and they can't be guessed: with counting ids, anyone could try `/incidents/43` to discover that incident 43 exists.
- **Every validation error says which field failed.** A 400 includes the full `flattenError` result, so the frontend can show each error next to the right input.
- **POST ignores unknown fields; PATCH rejects them.** On create, extra fields are dropped, so a client can't set `status` or `id` (mass assignment). On update, sending `id` or `createdAt` is almost certainly a client bug, so it's rejected with a 400 rather than silently ignored.
- **PATCH validates everything before changing anything.** If one field is invalid, nothing changes, so an incident is never left half-updated.
- **DELETE returns 204 with no body.** The client already knows what it deleted. Deleting the same incident twice returns 404 the second time, but the end state is the same, so a delete that may have failed can safely be retried.

## Known limitations

- Data is held in memory and lost on restart (PostgreSQL in Week 2).
- No authentication or permissions yet: the 401 and 403 responses in the contracts aren't implemented (Week 3).
- Deleting an incident leaves its comments behind in memory.
- No organisation separation: every user would see every incident. Next: each incident belongs to an organisation, and users only see their own.
- No pagination on `GET /incidents` (Week 4).
- No protection against concurrent edits: once data is in a database, two people editing the same incident at once could overwrite each other's changes.
- No CI pipeline, Docker image, security headers or rate limiting yet (Weeks 4, 7 and 8).
