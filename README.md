# opsflow

Monorepo for an AI helpdesk platform: multi-tenant support with role-based access control, ticket management, and AI-assisted triage.

Built with [Turborepo](https://turborepo.dev), npm workspaces, and TypeScript.

## What's inside

### Apps

| App | Port | Description |
|-----|------|-------------|
| [`web`](./apps/web) | 3000 | Main Next.js frontend (Auth.js + Microsoft Entra ID) |
| [`docs`](./apps/docs) | 3001 | Swagger UI for the OpenAPI spec |
| [`api-service`](./apps/api-service) | 4000 | Express API server (`/v1/*`), Prisma + PostgreSQL |

### Packages

| Package | Description |
|---------|-------------|
| [`@repo/dtos`](./packages/dtos) | The API contract: OpenAPI 3.1 spec, plus TypeScript types and Zod schemas generated from it |
| [`@repo/ui`](./packages/ui) | Shared React component library (shadcn primitives + `M*` components) |
| [`@repo/typescript-config`](./packages/typescript-config) | Shared `tsconfig.json` presets |

## Prerequisites

- Node.js >= 24.22.1
- npm 11.x
- PostgreSQL, running locally (for `api-service`)

## Getting started

```sh
npm install
npm run gen          # generate contract types and the Prisma client
```

Each app needs its own `.env`. See the app READMEs for the variables.

### Development

Run all apps:

```sh
npm run dev
```

Run a single app:

```sh
npm run dev -- --filter=web
npm run dev -- --filter=docs
npm run dev -- --filter=api-service
```

Open the API docs on their own (no API server or database needed):

```sh
npm run docs
```

Then go to `http://localhost:3001/docs`.

### Other commands

```sh
npm run gen           # regenerate contract types/Zod schemas and the Prisma client
npm run build         # build the web app
npm run check-types   # typecheck across the monorepo (regenerates first)
npm run check         # lint and format check (Biome)
npm run check:fix     # lint and format with fixes
npm run test          # run tests (API tests need TEST_DATABASE_URL; see apps/api-service)
```

## Project structure

```
opsflow/
├── apps/
│   ├── api-service/   # Express backend
│   ├── docs/          # Swagger UI server
│   └── web/           # Next.js frontend
├── docs/              # Product and design documents
└── packages/
    ├── dtos/          # OpenAPI spec + generated types and Zod schemas
    ├── typescript-config/
    └── ui/            # Shared React components
```

## API contract

The API is defined in [`packages/dtos/openapi.yaml`](./packages/dtos/openapi.yaml). It is the single source of truth:

```
openapi.yaml ──(npm run gen)──► @repo/dtos             TypeScript types   → web, api-service
                                @repo/dtos/validation  Zod schemas        → api-service
```

To change the API, edit the spec, run `npm run gen`, and let the type errors show you what needs updating. See [`packages/dtos/README.md`](./packages/dtos/README.md) for the spec conventions.

The local API server runs at `http://localhost:4000/v1`. The API reference runs separately: `npm run docs`, then `http://localhost:3001/docs`.

## Documents

- [Product requirements](./docs/PRD.md)
- [Entity relationship diagram](./docs/erd.md)
- [Sign-in and onboarding flow](./docs/auth-flow.md)
- [API contract refactor: before and after](./docs/api-contract-refactor.md)

## Useful links

- [Turborepo docs](https://turborepo.dev/docs)
- [OpenAPI spec](./packages/dtos/openapi.yaml)
