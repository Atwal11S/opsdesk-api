# OpsDesk API

## What this project is

The backend for OpsDesk, an incident and customer-support management platform. A REST API built with Node.js, TypeScript, Fastify, Zod (validation) and Vitest (tests). Data is currently held in memory; a PostgreSQL database comes later.

## Commands

- `npm run dev`: start the server at http://localhost:3000, restarting on save
- `npm test`: run the test suite in watch mode
- `npx vitest run`: run the tests once

Run the tests after every change. Every test must pass before a task is finished.

## Project structure

- `src/app.ts`: `buildApp()` creates the Fastify app, the Zod schemas and every route. New routes go here.
- `src/server.ts`: starts the app with logging on. Don't add routes here.
- `src/data.ts`: seed data. `buildApp()` copies it with `structuredClone`, so each app (and each test) starts from the same data.
- `src/types.ts`: shared types, such as `Incident`. Add new types here.
- `src/app.test.ts`: the test suite.
- `docs/`: API contracts. `openapi.yaml`: the OpenAPI spec.

## API rules

### Validation
- Validate every URL parameter and request body with Zod's `safeParse`. Never use `parse`, which throws and causes a 500.
- After validating, use only `result.data`. Never read `request.params` or `request.body` again.
- Use `.trim()` on every text field, with `.min()` and `.max()` limits from the contract. Never `.length()`.

### Order of checks
Every route checks in this order, and does nothing else until all checks pass:
1. URL id is a valid UUID, otherwise 400
2. Body is valid, otherwise 400
3. The record exists, otherwise 404
4. Only then change or save anything

### Error responses
- Invalid id: `400 { "error": "Not a valid uuid" }`
- Invalid body: `400 { "error": "<message>", "details": z.flattenError(result.error) }`, always the full `flattenError`, never only `.fieldErrors`
- Missing record: `404 { "error": "<Thing> not found" }`

### Status codes
- Create: 201 with the new record
- Read and update: 200 with the record itself, never wrapped in an object
- Delete: 204 with no body: `reply.code(204).send()`
- Return what the request was about, never the whole list

### Building records
- Build new records field by field from `result.data`. Never spread or copy the request body (mass assignment).
- The server always sets `id` (`crypto.randomUUID()`), `createdAt` (`new Date().toISOString()`) and any field the contract marks "server sets".
- Annotate new records with their type (`const comment: Comment = { ... }`).

### TypeScript
- Never use `as`, `!` or `?.` to make a type error go away. A type error usually points at a real bug: fix the cause.
- Keep the code free of red underlines. `tsx` doesn't check types, so a running server proves nothing.

## Testing rules

- Every test calls `buildApp()` itself and sends requests with `app.inject()`.
- Every test checks the status code, and checks everything its name promises.
- Each route needs tests for success, each 400, and the 404, matching the contract.
- Check our own error messages exactly, but not Zod's wording: check that `fieldErrors` has the right property instead.
- **Never change, skip or delete an existing test to make it pass.** If a test fails, the code is wrong, unless the contract has changed. If you believe a test itself is wrong, stop and explain why instead of changing it.

## Contracts

- Incidents: `openapi.yaml`
- Comments: `docs/comments-contract.md`

Code must match the contracts exactly: URLs, fields, limits, status codes and error shapes. If a contract is unclear or seems wrong, ask before writing code. Never change a contract to fit the code.