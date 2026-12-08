# Sign-in and onboarding flow

How a person gets from "Sign in" to a working session, across the web app and the API. This describes the code **as built**. Anything not built yet is listed at the end.

The API rules (which branch wins, and why) are defined in the contract: see `POST /auth/session` and `POST /organizations/bootstrap` in [`packages/dtos/openapi.yaml`](../packages/dtos/openapi.yaml), or in the docs app at `http://localhost:3001/docs`. For the original product intent, see [PRD.md](./PRD.md) §3 and §5.

## The journey

```mermaid
sequenceDiagram
    actor U as User
    participant W as Web app (Auth.js)
    participant E as Entra ID
    participant A as API

    U->>W: Sign in (/auth/sign-in)
    W->>E: Redirect
    E-->>W: ID token
    W->>A: POST /v1/auth/session (Bearer ID token)
    A->>A: verify token (jose), then resolve the user
    A-->>W: { user, organization, needsOnboarding }
    W->>W: store status, role, org in the session cookie (JWT)
    W-->>U: proxy.ts redirects by status
```

1. **Sign in.** `/auth/sign-in` starts the Entra ID (CIAM) sign-in through Auth.js ([`apps/web/lib/auth.ts`](../apps/web/lib/auth.ts)).
2. **Sync with the API.** In the Auth.js `jwt` callback, the web app sends the ID token to `POST /v1/auth/session` ([`sync-app-session.ts`](../apps/web/lib/api/sync-app-session.ts)). This happens **once, at sign-in**.
3. **The API resolves the user.**
   - The auth middleware verifies the token against the tenant's keys and pulls out `oid`, `email` and `name` ([`services/auth/session.ts`](../apps/api-service/src/services/auth/session.ts)).
   - [`provision.ts`](../apps/api-service/src/services/auth/provision.ts) then finds or creates the user (next section).
4. **Store the result.** The web app copies `status`, `role`, `organizationId` and `needsOnboarding` into the Auth.js session.
5. **Route by status.** On every request, [`proxy.ts`](../apps/web/proxy.ts) redirects according to the stored status (see [Where the web app sends each status](#where-the-web-app-sends-each-status)).

## How the API resolves the user

```mermaid
flowchart TD
    S([POST /auth/session]) --> E{User row exists?}
    E -- yes --> D{status}
    D -- DEACTIVATED --> X[403 ACCOUNT_DEACTIVATED]
    D -- PENDING_ONBOARDING --> O1[200, needsOnboarding: true]
    D -- ACTIVE / PENDING_APPROVAL --> R[200, user + organization]
    E -- no --> I{Unexpired PENDING<br/>invite for this email?}
    I -- yes --> IA[201: ACTIVE, invited role<br/>invite marked ACCEPTED]
    I -- no --> SD{organizationSubdomain<br/>in request body?}
    SD -- yes, org found --> PA[201: PENDING_APPROVAL<br/>role null]
    SD -- yes, no such org --> NF[404]
    SD -- no --> PO[201: PENDING_ONBOARDING<br/>no organization]
```

New users are created on their first call, so every signed-in person has a database row from the start, even before they belong to an org.

## Creating an organization (bootstrap)

A `PENDING_ONBOARDING` user creates their org with `POST /v1/organizations/bootstrap { name, subdomain }` ([`services/organization/bootstrap.ts`](../apps/api-service/src/services/organization/bootstrap.ts)):

1. The caller must be `PENDING_ONBOARDING`; anyone else gets **403**.
2. A taken subdomain returns **409**.
3. In one transaction, the API:
   - creates the organization
   - registers the owner's email domain as an **unverified** `OrganizationDomain`, unless it's a free provider such as gmail.com
   - updates the user to `role: OWNER`, `status: ACTIVE` and the new `organizationId`
4. If a colleague registered the same company domain first, the unique constraint fires and the caller gets **409** and should ask that colleague for an invite. People are never silently joined to an org they didn't ask for.

The response has the same shape as `/auth/session`, with `needsOnboarding: false`.

## User status lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING_ONBOARDING: first sign-in, no invite, no subdomain
    [*] --> ACTIVE: first sign-in with an invite
    [*] --> PENDING_APPROVAL: first sign-in with a subdomain
    PENDING_ONBOARDING --> ACTIVE: bootstrap, becomes OWNER
    PENDING_APPROVAL --> ACTIVE: approve (not built yet)
    ACTIVE --> DEACTIVATED: deactivate (not built yet)
```

| Status | organizationId | role | Can do |
|---|---|---|---|
| `PENDING_ONBOARDING` | null | null | create an org (bootstrap) |
| `PENDING_APPROVAL` | set | null | nothing; waits for an Admin/Owner |
| `ACTIVE` | set | set | everything their role allows |
| `DEACTIVATED` | set | kept | nothing; `/auth/session` returns 403 |

## Where the web app sends each status

Rules live in [`proxy.ts`](../apps/web/proxy.ts) and [`lib/rbac/route-access.ts`](../apps/web/lib/rbac/route-access.ts).

| Situation | Redirect |
|---|---|
| Not signed in, on a protected page | `/auth/sign-in` |
| Signed in, on a public page (`/`, sign-in, …) | that user's home page (below) |
| `PENDING_ONBOARDING` or `needsOnboarding` | `/onboarding` |
| `PENDING_APPROVAL` | `/pending-approval` |
| `DEACTIVATED` | `/auth/sign-in` |
| `ACTIVE` | `/dashboard`, then role rules: `/admin` needs OWNER or ADMIN |

## Invites

An Owner or Admin with `ACTIVE` status creates an invite (`POST /v1/organizations/invites`) with an email and a role.

- **OWNER can't be granted by invite:** the API returns 403 `ROLE_NOT_INVITABLE`.
- **Matching happens on first sign-in only:** the invite is applied when a *new* identity signs in with the same email (step "invite" in the flowchart above).

## Not built yet, and known gaps

**Missing pieces**
- **No onboarding form.** `/onboarding` is a placeholder page, so nothing in the web app calls `POST /organizations/bootstrap` yet.
- **No approval.** `POST /users/{userId}/approve` isn't implemented, so a `PENDING_APPROVAL` user can't be approved.
- **Subdomain join can't happen from the web app.** It never sends `organizationSubdomain`, so the `PENDING_APPROVAL` path can't be reached from the UI.
- **Spec routes not built:** `GET /auth/me`, the user management routes, and the API-side guard that limits `PENDING_ONBOARDING` users to bootstrap and `/auth/me`.

**Known gaps**
- **The session is only synced at sign-in.** A status change (approved, bootstrapped, deactivated) doesn't reach the web session until the person signs in again.
- **Any sync failure looks like onboarding.**
  - In `lib/auth.ts`, if `/auth/session` fails for any reason (API down, 403 deactivated, …), the session is marked `PENDING_ONBOARDING`.
  - A deactivated user is therefore sent to `/onboarding` instead of being blocked.
- **Invite matching is limited:**
  - The email comparison is exact (case-sensitive).
  - An invite is never applied to someone who already has a `PENDING_ONBOARDING` row.
