# api-service

Express API server for the opsflow helpdesk platform.

Implements the contract defined in [`packages/dtos/openapi.yaml`](../../packages/dtos/openapi.yaml).

## Development

From the repo root:

```sh
npm run dev -- --filter=api-service
```

Or from this directory:

```sh
npm run dev
```

The server starts at [http://localhost:4000](http://localhost:4000). All routes are prefixed with `/v1`.

## Scripts

| Script | Description |
|--------|-------------|
| `dev` | Start with hot reload (`tsx watch`) |
| `build` | Generate the Prisma client and compile TypeScript to `dist/` |
| `start` | Run compiled output |
| `check` / `check:fix` | Biome lint and format |
| `check-types` | Generate the Prisma client and run the TypeScript check |
| `generate` | Generate the Prisma client (`src/generated/prisma`) |
| `migration:create` | Create a migration without applying it |
| `migrate` | Apply pending migrations (`prisma migrate deploy`) |
| `test` / `test:watch` | Integration tests against a real Postgres (needs `TEST_DATABASE_URL`, see [Tests](#tests)) |

## Environment

Copy `.env.example` to `.env`.

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | yes | — | Local PostgreSQL connection string |
| `AUTH_CIAM_TENANT_ID` | yes | — | Entra ID (CIAM) tenant used to verify tokens |
| `AUTH_API_AUDIENCE` | yes | — | Accepted access-token audience: the app registration's client ID (comma-separated if more than one) |
| `ALLOWED_ORIGINS` | no | none | Comma-separated CORS origins, e.g. `http://localhost:3000,http://localhost:3001` (the web app and the API docs) |
| `PORT` | no | `4000` | Server port |
| `LOG_LEVEL` | no | `info` | pino log level |
| `NODE_ENV` | no | — | `production` turns off pretty logs and the response contract check |

The app uses a local database (`optiops` by default), not Supabase.

## Database

Requires PostgreSQL running locally. Prisma reads `DATABASE_URL` from `.env` via `prisma.config.ts`.

```sh
# Create database (once)
createdb optiops

# Apply migrations
npx prisma migrate dev

# Regenerate client after schema changes
npm run generate

# Browse data
npx prisma studio
```

## Code structure

```
src/
├── index.ts              # starts the server
├── app.ts                # Express app; errorHandler is registered last
├── routes/               # path → middleware → controller
├── middleware/
│   ├── authenticate.ts   # verifies the bearer token, sets req.auth (who)
│   └── requireMember.ts  # loads the ACTIVE member + role, sets req.actor (what)
├── controllers/          # validate input, call a service, send the response
├── services/             # business logic and Prisma queries
├── db/
│   ├── public-selects.ts # Prisma selects that match the contract models
│   └── identity.ts       # byEntraIdentity(oid): find a user by their Entra ID
└── utils/
    ├── apiError.ts       # ApiError, apiError(), errorHandler
    └── sendJson.ts       # typed response helper with dev-time contract check
```

## Conventions

Request types and schemas come from `@repo/dtos`, which is generated from the spec. Don't write DTOs by hand.

**Routes** declare who may call them. `authenticate` checks the token; `requireMember(...roles)` loads the caller from the database and rejects anyone who isn't an ACTIVE member of an organization with one of those roles (so onboarding and deactivated users are refused):

```ts
router.use(authenticate);
router.post("/invites", requireMember("OWNER", "ADMIN"), createInvite);
```

**Controllers** validate with the generated Zod schema and respond with `sendJson`. They have no `try/catch`: Express 5 forwards errors from async handlers to `errorHandler`. They read the caller with `getAuthorizedMember(req)` (or `getVerifiedClaims(req)` on routes without `requireMember`).

```ts
export async function createInvite(req: Request, res: Response) {
	const body = zPostOrganizationsInvitesBody.parse(req.body);
	const invite = await createOrganizationInvite(getAuthorizedMember(req), body);
	sendJson(res, 201, zPostOrganizationsInvitesResponse, invite);
}
```

**Tenant scoping.** Every tenant-scoped service takes the `Actor` and filters every query by `actor.organizationId`. The organization never comes from the URL, body or query. Each new endpoint gets a test in `test/` proving another organization's data is invisible to it.

**Services** query with a public select, so only the contract's fields leave the database:

```ts
export const userPublicSelect = { id: true, /* … every User field */ }
	satisfies Record<keyof User, true>   // exactly the contract's fields
	satisfies Prisma.UserSelect;         // every key is a real column
```

**Errors.** Throw `apiError(status, message)` or `apiError({ status, code, message })`. `errorHandler` maps errors to responses:

| Thrown | Response |
|---|---|
| `ApiError` | its status, `{ code?, message }` |
| `JOSEError` (bad or expired token) | 401 |
| `ZodError` (request failed its schema) | 400, with the problems listed |
| anything else | 500, logged as `METHOD /url failed` |

**Response check.** Outside production, `sendJson` checks the JSON form of every response against its contract schema. A mismatch is a server bug, so it becomes a 500 and is logged with the field that failed. `Date` values are fine where the contract has a string, because `res.json()` serialises them to ISO strings.

### Adding an endpoint

1. Add the path and schemas to `packages/dtos/openapi.yaml`, following its [conventions](../../packages/dtos/README.md#spec-conventions).
2. Run `npm run gen` from the repo root.
3. If it returns a new model, add a public select to `db/public-selects.ts`.
4. Write the service, then the controller (`zXxx.parse` → service → `sendJson`), then the route.

## Tests

Integration tests in `test/` call the real Express app and a real Postgres database. Only Entra token verification is replaced: a test token is the base64url-encoded claims (see `test/setup.ts`).

```sh
createdb opsflow_test   # once
TEST_DATABASE_URL="postgresql://USER:PASSWORD@localhost:5432/opsflow_test" npm test
```

Every test wipes the database, so `TEST_DATABASE_URL` must name a separate database whose name contains `test`; the run refuses anything else. Migrations are applied automatically at the start of each run. CI runs the same tests against a Postgres service.

## Health check

```sh
curl http://localhost:4000/v1/health
# {"status":"ok"}  (503 {"status":"unavailable"} if the database is unreachable)
```
