# OpsDesk API

## What this project is

The backend for OpsDesk, an incident and customer-support management platform. A REST API built with Node.js, TypeScript, Fastify, Zod (validation) and Vitest (tests). Data is held in memory; PostgreSQL comes later.

## Commands

- `npm run dev`: start the server at http://localhost:3000, restarting on save
- `npm test`: run the tests once
- `npm run check`: typecheck, lint, format check and tests. Run it after every change; it must pass before a task is finished.

## Project structure

- `src/app.ts`: `buildApp()` creates the app and registers each feature plugin
- `src/server.ts`: loads the config and starts the server. Don't add routes here.
- `src/config.ts`: environment variables, validated with Zod. New settings go here, with a default and a line in `.env.example` and the README.
- `src/store.ts`: in-memory data, copied fresh for each `buildApp()`
- `src/data/seed.ts`: seed data
- `src/shared/`: code used by more than one feature
- `src/features/<feature>/`: one folder per feature, containing `<feature>.routes.ts` (a Fastify plugin), `<feature>.schemas.ts`, `<feature>.types.ts` and `<feature>.test.ts`
- New features get their own folder and are registered in `app.ts`.
- `docs/`: API contracts. `openapi.yml`: the OpenAPI spec.
- `OpsDesk/`: Bruno collection for trying the API by hand.

## API rules

### Validation

- Validate every URL parameter and request body with Zod's `safeParse`. Never `parse`, which throws and causes a 500.
- After validating, use only `result.data`. Never read `request.params` or `request.body` again.
- Use `.trim()` on text fields, with `.min()` and `.max()` limits from the contract. Never `.length()`.

### Order of checks

1. URL id is a valid UUID, otherwise 400
2. Body is valid, otherwise 400
3. The record exists, otherwise 404
4. Only then change or save anything

### Error responses

- Invalid id: `400 { "error": "Not a valid uuid" }`
- Invalid body: `400 { "error": "Invalid <thing>", "details": z.flattenError(result.error) }`, always the full `flattenError`, never only `.fieldErrors`
- Missing record: `404 { "error": "<Thing> not found" }`

### Status codes

- Create: 201 with the new record
- Read and update: 200 with the record itself, never wrapped
- Delete: 204 with no body: `reply.code(204).send()`
- Return what the request was about, never the whole list

### Building records

- Build new records field by field from `result.data`. Never spread or copy the request body.
- The server sets `id` (`crypto.randomUUID()`), `createdAt` (`new Date().toISOString()`) and any field the contract marks "server sets".
- Annotate new records with their type (`const comment: Comment = { ... }`).
- Compare timestamps with `Date.parse`, never as text.

### TypeScript

- Never use `as`, `!` or `?.` to make a type error go away. ESLint enforces the first two.
- `tsx` doesn't check types, so a running server proves nothing. `npm run check` must pass.

## Testing rules

- Tests sit next to the code: `features/<feature>/<feature>.test.ts`. Shared ids are in `src/test/fixtures.ts`.
- Every test calls `buildApp()` itself and sends requests with `app.inject()`.
- Every test checks the status code, and checks everything its name promises.
- Each route needs tests for success, each 400 and the 404, matching the contract.
- Check our own error messages exactly, but not Zod's wording: check that `fieldErrors` has the right property instead.
- **Never change, skip or delete an existing test to make it pass.** If you believe a test is wrong, stop and explain why.

## Contracts

- Incidents: `openapi.yml`
- Comments: `docs/comments-contract.md`

Code must match the contracts exactly: URLs, fields, limits, status codes and error shapes. If a contract is unclear or seems wrong, ask before writing code. Never change a contract to fit the code.
