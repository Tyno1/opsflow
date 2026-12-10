# @repo/dtos

The API contract for opsflow.

**Single source of truth:** [`openapi.yaml`](./openapi.yaml) (OpenAPI 3.1). One
generator, [`@hey-api/openapi-ts`](https://heyapi.dev), produces both the
TypeScript types and the Zod schemas from it in a single run, so the two cannot
drift apart. Configuration: [`openapi-ts.config.ts`](./openapi-ts.config.ts).

## Entry points

| Import | Contents | Used by |
|---|---|---|
| `@repo/dtos` | TypeScript types (`src/generated/types.gen.ts`) | web, api-service |
| `@repo/dtos/validation` | Zod schemas (`src/generated/zod.gen.ts`) | api-service |
| `@repo/dtos/openapi.yaml` | the parsed spec (`src/openapi-yaml.ts`) | docs (Swagger UI) |

```ts
// Types: models and per-endpoint request/response types
import type { User, Role, PostAuthSessionResponse } from "@repo/dtos";

// Zod: models (zUser) and per-endpoint schemas (zPostOrganizationsInvitesBody, zGetOrganizationsInvitesQuery, …)
import { zPostOrganizationsInvitesBody } from "@repo/dtos/validation";
```

## Generate

```sh
npm run generate        # in this package
npm run gen             # from the repo root
```

Generated files live in `src/generated/` and are committed. Never edit them.

## Spec conventions

- **Response schemas list every property in `required`.** A response always
  contains every field; "no value" is `null`, never a missing key.
- **Nullability is explicit:** `type: [ string, "null" ]`, or
  `anyOf: [ { $ref: … }, { type: "null" } ]` for references.
- **Request schemas** use `required` only for fields the client must send;
  fields with a `default` may be omitted.
- **Objects are strict.** The generated Zod schemas reject unknown keys
  (configured in `openapi-ts.config.ts`).
