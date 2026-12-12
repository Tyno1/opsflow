# Sign-in and onboarding flow

How a person gets from "Sign in" to a working session, across the web app and the API. This describes the code **as built**. Anything not built yet is listed at the end.

The API rules (which branch wins, and why) are defined in the contract: see `POST /auth/session` and `POST /organizations/bootstrap` in [`packages/dtos/openapi.yaml`](../packages/dtos/openapi.yaml), or in the docs app at `http://localhost:3001/docs`. For the original product intent, see [PRD.md](./PRD.md) §3 and §5.

## One address for every organization

Everyone signs in at the same address (`app.opsflow.com`; locally `localhost:3000`). The URL never says which organization someone belongs to. After sign-in, the API loads the person's user record, and **every request is scoped to that record's `organizationId`**. Two people from different companies use the same pages and see only their own organization's data. The organization's `handle` (e.g. `acme`) is a unique identifier, not part of any address.

Joining an existing organization is **invite-only**. Someone who signs in without an invite can only create a new organization.

## The journey

```mermaid
sequenceDiagram
    actor U as User
    participant W as Web app (Auth.js)
    participant E as Entra ID
    participant A as API

    U->>W: Sign in (/auth/sign-in)
    W->>E: Redirect
    E-->>W: ID token, access token, refresh token
    W->>A: POST /v1/auth/session (Bearer access token)
    A->>A: verify token (jose), then resolve the user
    A-->>W: { user, organization }
    W->>W: store status, role, org in the session cookie (JWT)
    W-->>U: proxy.ts redirects by status
```

1. **Sign in.** `/auth/sign-in` starts the Entra ID (CIAM) sign-in through Auth.js ([`apps/web/lib/auth.ts`](../apps/web/lib/auth.ts)).
2. **Sync with the API.** In the Auth.js `jwt` callback, the web app sends its access token (see [Tokens](#tokens)) to `POST /v1/auth/session`, through `callApi` in [`lib/api/client.ts`](../apps/web/lib/api/client.ts). This happens at sign-in, each time the token is refreshed, and whenever a server action calls `updateSession()`.
3. **The API resolves the user.**
   - The auth middleware verifies the token against the tenant's keys and pulls out `oid`, `email` and `name` ([`services/auth/session.ts`](../apps/api-service/src/services/auth/session.ts)).
   - [`provision.ts`](../apps/api-service/src/services/auth/provision.ts) then finds or creates the user (next section).
4. **Store the result.** The web app copies the user's `id`, `status`, `role` and `organizationId` into the Auth.js session. `PENDING_ONBOARDING` means the user must create an organization first.
5. **Route by status.** On every request, [`proxy.ts`](../apps/web/proxy.ts) redirects according to the stored status (see [Where the web app sends each status](#where-the-web-app-sends-each-status)).

## Tokens

The web server is the API's only caller. The browser never holds a token: tokens live in the encrypted Auth.js session cookie, and `session.user` carries none.

**Which token is sent.** The web app requests the API scope (`AUTH_API_SCOPE`, `api://<client-id>/access`) at sign-in and sends the resulting **access token** ([`lib/api/access-token.ts`](../apps/web/lib/api/access-token.ts)). The ID token is only used by Auth.js to identify the user; it is never sent to the API.

**What the API checks** ([`services/auth/session.ts`](../apps/api-service/src/services/auth/session.ts)):
- the signature, against the tenant's published keys
- the issuer, `https://<tenant>.ciamlogin.com/<tenant>/v2.0`
- the audience, one of `AUTH_API_AUDIENCE`
- the `scp` claim includes `access`. The web app and the API share one app registration, so an ID token has the same audience as an access token; only the scope check tells them apart.

**Refresh.**
- Sign-in requests `offline_access`, so Entra returns a refresh token.
- The session token stores `accessToken`, `refreshToken` and `expiresAt`. The expiry comes from Entra's token response (`expires_in`), not from decoding the token.
- On each request, the `jwt` callback refreshes the token at the tenant's token endpoint when it is within a minute of expiry. It then re-syncs with `POST /auth/session`. This callback runs in `proxy.ts` on every page request, so the refreshed cookie is saved there.
- If Entra refuses the refresh token, the session is marked `SessionExpired` and the person signs in again. On a network error or an Entra outage, the session is marked `SessionUnavailable` but keeps its tokens, so the next request tries again.

**Calling the API from pages.** Server components, server actions and route handlers use `apiFetch` from [`lib/api/client.ts`](../apps/web/lib/api/client.ts). It reads the token from the session cookie and adds the `Authorization` header. If the request's cookie still holds an expiring token, it refreshes the token for that call. It throws `ApiError(status, code)` on any non-2xx response.

**Keeping the session current.** Role, status and organization are re-read from the API whenever the token is refreshed, so a role change or a deactivation reaches the web session within one token lifetime (about an hour). After an action that changes them right away, such as creating an organization, the server action calls `updateSession()` (exported from `lib/auth.ts`); the `jwt` callback then re-syncs at once. The API itself never relies on the session: it reads status and role from the database on every request.

**Reading the session in pages.** Server components call `getSession()` from [`lib/session.ts`](../apps/web/lib/session.ts), not `auth()` directly. It is `auth()` wrapped in React's `cache()`, so a layout, a page and their components share one result per request. Without it, each `auth()` call decrypts the cookie again and, in the minute before the token expires, refreshes it again: server components can't save the refreshed cookie, only `proxy.ts` can. Client components get what they need as props; the app has no `SessionProvider` or `useSession()`. The session decides what to show; access control stays in `proxy.ts` and the API.

### API scope setup in Entra

The app registration used for sign-in also exposes the API. To set it up in a new tenant:

1. **Expose an API.** Under *Expose an API*, set the Application ID URI (`api://<client-id>`) and add a scope named `access`, consent by admins only.
2. **Set the token version.** In the manifest, set `requestedAccessTokenVersion` to `2`, so access tokens use the `…/v2.0` issuer the API checks.
3. **Add the email claim.** Under *Token configuration*, add the `email` optional claim to the **access** token. The API needs `email` to match invites.
4. **Grant the app access.** Under *API permissions*, add this registration's `access` scope and grant admin consent.
5. **Configure both apps:**
   - **web:** `AUTH_API_SCOPE=api://<client-id>/access`
   - **api-service:** `AUTH_API_AUDIENCE=<client-id>` (v2 access tokens carry the client ID as `aud`)

## How the API resolves the user

```mermaid
flowchart TD
    S([POST /auth/session]) --> E{User row exists?}
    E -- yes --> D{status}
    D -- DEACTIVATED --> X[403 ACCOUNT_DEACTIVATED]
    D -- PENDING_ONBOARDING --> O1[200, organization: null]
    D -- ACTIVE --> R[200, user + organization]
    E -- no --> I{Unexpired PENDING<br/>invite for this email?}
    I -- yes --> IA[201: ACTIVE, invited role<br/>invite marked ACCEPTED]
    I -- no --> PO[201: PENDING_ONBOARDING<br/>no organization]
```

New users are created on their first call, so every signed-in person has a database row from the start, even before they belong to an org.

## Creating an organization (bootstrap)

A `PENDING_ONBOARDING` user creates their org with `POST /v1/organizations/bootstrap { name, handle }` ([`services/organization/bootstrap.ts`](../apps/api-service/src/services/organization/bootstrap.ts)):

1. The caller must be `PENDING_ONBOARDING`; anyone else gets **403**.
2. The handle must be 3–40 lowercase letters, digits or hyphens (otherwise **400**), and a taken handle returns **409** `HANDLE_TAKEN`.
3. In one transaction, the API:
   - creates the organization
   - registers the owner's email domain as an **unverified** `OrganizationDomain`, unless it's a free provider such as gmail.com
   - updates the user to `role: OWNER`, `status: ACTIVE` and the new `organizationId`
4. If another organization has **verified** the caller's company domain, the caller gets **409** `DOMAIN_CLAIMED` and should ask that organization for an invite. An unverified domain blocks nobody, so two colleagues can each create an organization; once one verifies the domain, the other keeps working but no new organization can be created for it. People are never silently joined to an org they didn't ask for.

The response has the same shape as `/auth/session`: the user, now `ACTIVE` `OWNER`, and the new organization.

## User status lifecycle

```mermaid
stateDiagram-v2
    [*] --> PENDING_ONBOARDING: first sign-in, no invite
    [*] --> ACTIVE: first sign-in with an invite
    PENDING_ONBOARDING --> ACTIVE: bootstrap, becomes OWNER
    ACTIVE --> DEACTIVATED: deactivate (not built yet)
```

| Status | organizationId | role | Can do |
|---|---|---|---|
| `PENDING_ONBOARDING` | null | null | create an org (bootstrap) |
| `ACTIVE` | set | set | everything their role allows |
| `DEACTIVATED` | set | kept | nothing; `/auth/session` returns 403 |

## Where the web app sends each status

Rules live in [`proxy.ts`](../apps/web/proxy.ts) and [`lib/rbac/route-access.ts`](../apps/web/lib/rbac/route-access.ts).

| Situation | Redirect |
|---|---|
| Not signed in, on a protected page | `/auth/sign-in` |
| Signed in, on a public page (`/`, sign-in, …) | that user's home page (below) |
| Session error (`AccountDeactivated`, `SessionExpired`, `SessionUnavailable`) | `/auth/sign-in?error=<error>`, which shows a message for it; no other page is reachable |
| `PENDING_ONBOARDING`, on any page other than onboarding | `/onboarding` |
| `ACTIVE`, on `/onboarding` | `/dashboard` |
| `ACTIVE`, on a page their role can't use (`/admin` needs OWNER or ADMIN) | `/dashboard` |

## How someone becomes an Owner

- **Creating an organization** (bootstrap): the creator becomes its first OWNER. This is the only path built so far.
- **Promotion by an existing Owner** (`PATCH /users/{userId}`, not built yet). Only an OWNER can grant OWNER, or change an Owner's role.
- **Never** by invite (403 `ROLE_NOT_INVITABLE`), and an Admin can't grant it (403 `ROLE_NOT_ASSIGNABLE`).
- An organization can have several Owners but always keeps at least one ACTIVE Owner. Demoting or deactivating the last one returns 409 `LAST_OWNER`.

## Invites

An Owner or Admin with `ACTIVE` status creates an invite (`POST /v1/organizations/invites`) with an email and a role.

- **OWNER can't be granted by invite:** the API returns 403 `ROLE_NOT_INVITABLE`.
- **Matching happens at sign-in:** the invite is applied when someone signs in with the invited email and is either new or still `PENDING_ONBOARDING` (step "invite" in the flowchart above). Someone already `ACTIVE` in another organization is not moved.

## Not built yet, and known gaps

**Missing pieces**
- **Spec routes not built:** `GET /auth/me`, the user management routes, and the API-side guard that limits `PENDING_ONBOARDING` users to bootstrap and `/auth/me`.

**Known gaps**
- **Role and status changes reach the web session at the next token refresh** (up to about an hour), unless a server action calls `updateSession()`. This affects which pages the web app shows; the API always checks the database.
- **Refresh has no end-to-end test.** The token helpers have unit tests, but the full refresh needs a real Entra sign-in.

## Failure handling

- **Deactivated account:** `/auth/session` returns 403 `ACCOUNT_DEACTIVATED`; the web session is marked `AccountDeactivated` and every protected page redirects to `/auth/sign-in?error=AccountDeactivated`, which explains why.
- **API unreachable or failing during sign-in:** the session is marked `SessionUnavailable` and the person is sent back to sign-in with a "try again" message. It is never treated as onboarding.
- **Refresh token refused** (expired, revoked, or the password changed): the session is marked `SessionExpired` and the person is sent to `/auth/sign-in?error=SessionExpired`.
- **Two first sign-ins at once** (e.g. two tabs): the second one finds the user the first one created and continues as an existing user.
- **Invite matching:** emails are compared case-insensitively, and an invite is also applied to someone who signed up (PENDING_ONBOARDING) before being invited. Each invite can be accepted once.
