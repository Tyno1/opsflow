# API contract refactor: before and after

Branch: `feature/frontend_update` · Scope: `packages/dtos`, `apps/api-service`

## Summary

The API's contract layer had grown into two code generators, about 145 hand-written wrapper files, and a set of helper utilities, and they did not all agree. The most visible symptom was that **every successful response with a date in it failed with a 500**. The refactor reduces this to:

- **one source of truth:** `openapi.yaml`
- **one generator:** `@hey-api/openapi-ts`, which writes the TypeScript types and the Zod schemas in the same pass
- **no wrappers:** controllers call the generated schemas directly
- **one error handler:** for the whole API
- **one remaining helper:** `sendJson`, which checks responses against the contract in development

| | Before | After |
|---|---|---|
| Spec version | OpenAPI 3.0.3 | OpenAPI 3.1.0 |
| Generators | `openapi-typescript` + `@cerios/openapi-to-zod` | `@hey-api/openapi-ts@0.99.0` (pinned) |
| Files in `packages/dtos/src` | 148 | 3 (two generated, one YAML loader) |
| Request validation | `parseBody` / `parseQuery` wrappers | `zXxx.parse(req.body)` |
| Error handling | `try/catch` + `sendApiError` in every handler | Express 5 forwards to one `errorHandler` |
| Database results | Full Prisma rows (every column) | Public selects that match the contract, checked at compile time |
| Response check | `schema.parse(rawPrismaObject)`, in production too | JSON form checked, development only |

---

## 1. The contract package (`packages/dtos`)

### Before

```
openapi.yaml (3.0.3)
 ├─ openapi-typescript      → src/generated/api.ts   (TypeScript types)
 └─ @cerios/openapi-to-zod  → src/generated/zod.ts   (Zod schemas)

src/entities/*.ts    11 files   type User = Schema<"User">
src/endpoints/**     ~125 files  type InvitePostRequest = PathRequest<typeof path, "post">
src/lib/path.ts, schema.ts       generic helpers that dig types out of api.ts
src/validation/index.ts          re-export of zod.ts
```

### The problems

1. **Two generators read the same spec differently.**
   - The TypeScript types and the Zod schemas came from different tools.
   - They disagreed on edge cases, such as fields with a `default` and some object maps.
   - A value could pass Zod validation and still not match its TypeScript type, or the other way round.
   - Keeping them aligned needed a drift-check script.
2. **`nullable` was silently ignored next to `$ref`.**
   - In OpenAPI 3.0, `nullable: true` next to a `$ref` has no effect.
   - So `api.ts` said, for example, that a user's `role` could never be null, while the database allowed null.
   - The types were wrong in a way the compiler could not see.
3. **No `required` lists on response schemas.**
   - Every response field was generated as optional (`z.uuid().optional()`, `id?: string`).
   - So the contract guaranteed nothing about what the API actually returned.
4. **A wrapper layer of about 145 files.**
   - Every endpoint had hand-written files re-exporting types from `api.ts` under new names (`InvitePostRequest`, `InvitePost403Response`, …).
   - Each new endpoint meant new files.
   - The same type had two or three names, which made it unclear which one to import.

### After

```
openapi.yaml (3.1.0)
 └─ @hey-api/openapi-ts → src/generated/types.gen.ts   (TypeScript types)
                        → src/generated/zod.gen.ts     (Zod schemas, same pass)
```

- **One generator.**
  - Types and schemas come from the same parse of the spec, so they cannot drift apart.
  - The drift-check script is gone.
  - The version is pinned exactly, because the generator's output format changes between minor versions.
- **3.1 null syntax.**
  - All 26 `nullable` fields were rewritten as `type: [X, "null"]`, or `anyOf: [$ref, {type: "null"}]` for references.
  - Three fields were found to be nullable in the database but not in the spec, and were fixed: `invitedByUserId`, `Ticket.sentiment` and `TicketActivity.metadata`.
- **`required` on 30 response schemas.**
  - Every response field is now present.
  - "No value" is written as `null`, never as a missing key.
- **Strict objects.**
  - A small resolver in `openapi-ts.config.ts` makes every generated object `z.strictObject`.
  - Unknown keys in a request are rejected instead of being silently dropped.
- **No wrappers.**
  - The package exports the generated files directly:
    - `@repo/dtos` → types (`User`, `PostAuthSessionResponse`, …)
    - `@repo/dtos/validation` → schemas (`zUser`, `zPostOrganizationsInvitesBody`, …)
  - The names follow one rule: `z` + method + path + `Body`/`Query`/`Path`/`Response`.

---

## 2. Responses: the Date bug

### Before

```ts
// validation/parseRequest.ts
export function sendJson(res, status, schema, data: unknown) {
	res.status(status).json(schema.parse(data));
}
// services returned raw Prisma rows: { createdAt: Date, ... }
```

### The problem

- Prisma returns `createdAt` as a JavaScript `Date`.
- The contract says it is an ISO string (`z.iso.datetime()`).
- `schema.parse` checked the `Date` object before `res.json()` had a chance to turn it into a string.
- So **every successful response containing a date failed validation**.
- `sendApiError` then turned the `ZodError` into a **500 "Invalid response shape"**.

There were also smaller problems:
- `data: unknown` meant the compiler never checked what a controller sent.
- The check ran on every response in production as well.

The first fix was a set of mapper functions (`toInviteDto`, …) that copied each field and converted dates. That worked, but it meant a hand-written mapper for every model, which became one more layer to keep in sync with the spec.

### After

```ts
// utils/sendJson.ts
export function sendJson<T extends z.ZodType>(res, status, schema: T, data: JsonInput<z.output<T>>) {
	if (checkResponses) {                               // NODE_ENV !== "production"
		const result = schema.safeParse(JSON.parse(JSON.stringify(data)));
		if (!result.success) throw new Error(`Response does not match the API contract:\n…`);
	}
	res.status(status).json(data);
}
```

- **It validates what the client actually receives.**
  - The data is serialised first, so a `Date` has already become an ISO string, exactly as it will on the wire.
  - No mappers are needed.
- **It is typed against the contract.**
  - `JsonInput<T>` is the contract type, with `Date` also allowed wherever the contract has a string.
  - Sending a missing field or a wrong type is now a compile error.
- **It runs in development only.** It catches contract drift while building features and costs nothing in production.
- **A failure is a 500 and is logged.**
  - A response that breaks the contract is a server bug, so it is deliberately not a 400.
  - The log message names the exact field.

---

## 3. Database results: public selects

### Before

```ts
type AuthSessionResult = {
	user: User;   // Prisma's full model type
	organization: Awaited<ReturnType<typeof prisma.organization.findUnique>> | null;
	…
};
prisma.user.findUnique({ where: … })   // returns every column
```

### The problem

- Queries loaded every column, including internal ones the contract never exposes.
- What the API returned depended on the shape of the database table, not on the contract.
- A new column added to the table would have started appearing in responses, or failing validation.
- Nothing tied the Prisma result to the contract type.

### After

```ts
// db/public-selects.ts
export const userPublicSelect = {
	id: true, identityProvider: true, externalId: true, organizationId: true,
	name: true, email: true, role: true, status: true, createdAt: true,
} satisfies Record<keyof User, true>     // exactly the contract's fields
  satisfies Prisma.UserSelect;            // every key is a real column

export type PublicUser = Prisma.UserGetPayload<{ select: typeof userPublicSelect }>;
```

- **Only the fields in the contract are fetched and returned.**
- **Two compile-time checks.** I confirmed each failure mode with a test, and each fails the build and names the field:

  | Mistake | Caught by |
  |---|---|
  | A field in the contract is missing from the select | `Record<keyof User, true>` |
  | An extra field that is not in the contract | `Record<keyof User, true>` |
  | A contract field that is not a database column | `Prisma.UserSelect` |

  The third case matters because Prisma's `select` accepts an unknown key without complaint when it is passed in through a variable. Without the second `satisfies`, that mistake would only show up when the query ran.
- **Why the contract's `User` type can't be used for the query result.**
  - The contract says `createdAt: string`; Prisma returns a `Date`.
  - `PublicUser` describes what the query really returns (correct field names, a `Date`).
  - `sendJson` then checks that it serialises to the contract `User`.

---

## 4. Request validation

### Before

```ts
// validation/parseRequest.ts
export function parseBody(schema, body)   { const r = schema.safeParse(body);  if (!r.success) throw apiError(400, format(r.error)); return r.data; }
export function parseQuery(schema, query) { …identical… }
```

### The problem

- There were two near-identical wrappers whose only job was to turn a `ZodError` into a 400.
- Meanwhile `sendApiError` turned any other `ZodError` into a 500.
- So what a `ZodError` meant depended on which helper had thrown it.

### After

```ts
const body = zPostOrganizationsInvitesBody.parse(req.body);
```

- Controllers call the generated schema directly.
- A thrown `ZodError` always means "the request broke the contract", and the error handler maps it to a **400** that lists the problems.
- Response problems no longer throw a `ZodError` (see section 2), so there is no ambiguity.

---

## 5. Error handling

### Before

There were three separate places that handled errors:

```ts
// every controller (5 handlers)
try { … } catch (error) { sendApiError(res, error, "POST /organizations/invites failed"); }

// auth middleware
try { … } catch (error) { next(error); }

// index.ts
app.use((err, _req, res, next) => { …; sendApiError(res, err); });
```

### The problem

- The same `try/catch` was copied into every handler.
- The log message was a hand-typed string, so it could fall out of date when a route changed.
- A handler that forgot the `try/catch` would fall through to a different code path.
- Express 5 already forwards errors from async handlers, so none of this was needed.

### After

```ts
// controllers: no try/catch
export async function createOrganisationInvite(req: Request, res: Response) {
	if (!req.auth) throw apiError(401, "Unauthorized, bearer token is required");
	const body = zPostOrganizationsInvitesBody.parse(req.body);
	const invite = await createOrganizationInvite(req.auth, body);
	sendJson(res, 201, zPostOrganizationsInvitesResponse, invite);
}

// index.ts: registered last
app.use(errorHandler);
```

One `errorHandler` maps every error:

| Thrown | Response |
|---|---|
| `ApiError` | its own status, plus `{ code?, message }` |
| `JOSEError` (bad or expired token) | 401 "Invalid or expired token" |
| `ZodError` (bad request) | 400, problems joined with `; ` |
| Anything else (including a response that breaks the contract) | 500 "Internal server error", logged as `METHOD /url failed` |
| Response headers already sent | passed on to Express |

The log context is now built from `req.method` and `req.originalUrl`, so it is always correct.

---

## 6. Other fixes on this branch

These are behaviour fixes made in the same files during the onboarding audit:

- **Deactivated users:** `POST /auth/session` returns **403 `ACCOUNT_DEACTIVATED`**, documented in the spec, instead of issuing a session.
- **Invites:**
  - The OWNER role can no longer be granted by invite (**403 `ROLE_NOT_INVITABLE`**).
  - Only **ACTIVE** admins can manage invites.
- **Logging:** pino redacts the `authorization`, `cookie` and `set-cookie` headers, and uses pretty printing only outside production.

---

## 7. What remains, and why

| Item | Why it stays |
|---|---|
| `sendJson` | It does two jobs nothing else covers: accepting `Date` where the contract has a string, and checking responses against the contract in development. |
| `ApiError` + `errorHandler` | This is the error model itself, not a wrapper. |
| `if (!req.auth)` in each handler | One line that tells TypeScript the user is authenticated. Typing the auth middleware's guarantee into the request type would remove it; that is a separate change. |
| Response check is development-only | This is deliberate. The selects plus the `JsonInput` type catch most mistakes at compile time, and the runtime check catches the rest during development. |

Not done yet: the generated fetch client is not used by `apps/web`. Its relative imports conflict with the project's NodeNext/Turbopack module resolution.

---

## 8. Verification

- `turbo run check-types`: passes across the whole repo (5/5).
- `npm run generate`: deterministic (running it twice gives the same output).
- Runtime schema tests: the request body, query, path and response schemas each accept valid input and reject invalid input.
- Error handler: a test app using the real error handler returned the expected status for each case (400 / 500 / 403 / 401 / 401 / 500).
- Select checks: all three failure modes in section 3 fail the build.
- Live API: `/health` returns 200; an authenticated route without a token returns 401.

---

## 9. Files

**`packages/dtos`**
- Modified: `openapi.yaml`, `package.json`, `README.md`
- Added: `openapi-ts.config.ts`, `src/generated/types.gen.ts`, `src/generated/zod.gen.ts`
- Removed: `openapi-to-zod.config.ts`, `src/entities/`, `src/endpoints/`, `src/lib/`, `src/validation/`, `src/index.ts`, `src/generated/{api,zod,index}.ts`

**`apps/api-service/src`**
- Added: `db/public-selects.ts`, `utils/sendJson.ts`
- Modified: `utils/apiError.ts` (`sendApiError` replaced by `errorHandler`), `index.ts`, `middleware/auth-middleware.ts`, `controllers/auth/session.ts`, `controllers/organization/{bootstrap,invite}.ts`, `services/auth/provision.ts`, `services/organization/{bootstrap,invite}.ts`, `helpers/pino-logger.ts`
- Removed: `validation/parseRequest.ts`

**Root**
- `turbo.json`: the `generate` task's inputs include `openapi-ts.config.ts`
