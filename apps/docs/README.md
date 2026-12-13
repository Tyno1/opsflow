# docs

Swagger UI for the opsflow API, built from the OpenAPI spec. **For local development only; it is not deployed.** It runs on its own: you don't need the API server or a database to read it.

## Start it

From the repo root:

```sh
npm run docs
```

Or from this directory:

```sh
npm run dev
```

Open [http://localhost:3001/docs](http://localhost:3001/docs). The raw spec is at [http://localhost:3001/openapi.json](http://localhost:3001/openapi.json), for importing into Postman, Insomnia or a client generator.

## Sending requests from the docs

Reading the docs needs nothing else running. To send requests with "Try it out":

1. Start the API too (`npm run dev -- --filter=api-service`). Requests go to the server listed in the spec, `http://localhost:4000/v1`.
2. Allow the docs origin in the API's `.env`, since the docs and the API are on different ports:
   ```
   ALLOWED_ORIGINS=http://localhost:3000,http://localhost:3001
   ```
3. For authenticated routes, click **Authorize** and paste an Entra access token for the API.

## Scripts

| Script | Description |
|--------|-------------|
| `dev` | Start the docs server on port 3001 (`npm run docs` from the root) |
| `check` | Run Biome lint and format check |
| `check:fix` | Run Biome lint and format with fixes |
| `check-types` | TypeScript check |

## Environment

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Server port |

## Dependencies

- `@repo/dtos`: the OpenAPI spec, already parsed (`import spec from "@repo/dtos/openapi.yaml"`)
- `swagger-ui-express`: serves Swagger UI. Its files come from the npm package, so it works offline

The spec lives in [`packages/dtos/openapi.yaml`](../../packages/dtos/openapi.yaml). It's read when the server starts, so restart the docs server after editing the spec.
