# web

Main Next.js frontend for opsflow.

## Development

From the repo root:

```sh
npm run dev -- --filter=web
```

Or from this directory:

```sh
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The API (`api-service`) needs to be running for sign-in to complete.

## Scripts

| Script | Description |
|--------|-------------|
| `dev` | Start the dev server on port 3000 (Turbopack) |
| `build` | Production build |
| `start` | Start production server |
| `check` | Run Biome lint and format check |
| `check:fix` | Run Biome lint and format with fixes |
| `check-types` | Generate Next.js route types and run the TypeScript check |
| `test` / `test:watch` | Run tests with Vitest |

## Environment

Copy `.env.example` to `.env`. The server refuses to start if a required variable is missing (`instrumentation.ts`).

| Variable | Description |
|----------|-------------|
| `AUTH_SECRET` | Auth.js session encryption secret |
| `AUTH_URL` | Public URL of this app, e.g. `http://localhost:3000` |
| `AUTH_CIAM_TENANT_ID` | Entra ID (CIAM) tenant |
| `AUTH_ENTRA_ID_CLIENT_ID` | App registration client ID |
| `AUTH_ENTRA_ID_CLIENT_SECRET` | App registration client secret |
| `API_BASE_URL` | API base URL, e.g. `http://localhost:4000/v1` |
| `AUTH_API_SCOPE` | The API scope, `api://<client-id>/access`. The API is called with an access token for it |

## Authentication flow

1. The user signs in at `/auth/sign-in` with Microsoft Entra ID, through Auth.js (`lib/auth.ts`).
2. After sign-in, the Auth.js callback in `lib/auth.ts` calls `POST /auth/session` on the API with the access token. The API creates or loads the user and returns their status and organization. The token is refreshed before it expires, and the membership is re-synced each time (`lib/api/access-token.ts`).
3. Pages and server actions call the API with `apiFetch` from `lib/api/client.ts`, which adds the token from the session cookie. The browser never sees a token. (`callApi` in the same file takes an explicit token; only the Auth.js callbacks need it.)
4. `proxy.ts` routes users by status: `/onboarding` for new users (no organization yet), back to sign-in if deactivated, and `/dashboard` otherwise. Every organization uses the same address; the organization always comes from the signed-in user. Role-based route access lives in `lib/rbac`.

The full flow, including what isn't built yet, is in [docs/auth-flow.md](../../docs/auth-flow.md).

## Structure

```
app/
├── auth/          # sign-in
├── onboarding/    # organization setup for new users
├── dashboard/     # authenticated app shell
├── actions/       # server actions (sign in / sign out)
└── components/    # app-specific components (Container, DashboardHeader, …)
lib/
├── auth.ts        # Auth.js configuration
├── session.ts     # getSession(): auth() cached per request, for server components
├── api/           # calls to api-service
└── rbac/          # route access rules
proxy.ts           # request-time redirects
```

## Dependencies

Uses shared packages from the monorepo:

- `@repo/ui`: shared React components. Import them by path, e.g. `@repo/ui/components/molecules/MCard/MCard`.
- `@repo/dtos`: API contract types, e.g. `PostAuthSessionResponse`.
- `@repo/typescript-config`: TypeScript config
