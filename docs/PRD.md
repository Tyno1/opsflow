# Product Requirements Document
## AI-Powered Multi-Tenant Helpdesk Platform

**Author:** [Your Name]
**Status:** Draft
**Last updated:** [Date]

---

## 1. Overview

A multi-tenant **internal IT/service-desk platform** (Jira Service
Management / ServiceNow-style, not Zendesk/Intercom-style) serving
multiple independent companies ("organizations") from one deployment.
Each organization's own employees raise tickets against their own
internal teams, e.g. Sales or HR raising a ticket to the Tech/IT
department, with role-based access, ITIL-aligned ticket classification
(type, department, category, subcategory), and AI-assisted triage,
reply suggestions, and thread summarization within each org.

This is deliberately **B2B only**: every user is an employee of the
organization or a contractor it invites. External customer-facing
support is a segment dominated by cheap, deeply-integrated incumbents
(Gorgias for Shopify/e-commerce, Zendesk generally) whose core value is
commerce-platform integration this project doesn't build. Internal ITSM
for small-to-mid companies is the less saturated, more differentiated
angle, and it exercises every architectural pattern this project sets
out to demonstrate (multi-tenancy, RBAC, async AI, event-driven
notifications).

Everyone signs in at one address (`app.opsflow.com`), and a person's
organization comes from their own user record, never from the URL.
Joining an existing organization is invite-only: someone with no invite
creates a new organization and becomes its Owner. Every person (Owner,
Admin, Specialist or Requester) flows through the same Entra ID identity
layer and the same invite-based trust model; there is no public self-service flow, since everyone using
this product has a real relationship to the org (an employee, or an
invited contractor).

**Why this project:** demonstrates multi-tenancy, RBAC, real-time
systems, applied AI, and ITIL-aligned service-desk design in one
cohesive domain. Specifically:

- **Multi-tenancy**: org-scoped data isolation enforced at the API layer
  (not just hidden in the UI), with the organization always derived
  from the signed-in user, and a single invite-based provisioning
  model applied consistently across every role.
- **RBAC**: four-role model (Owner/Admin/Specialist/Requester) plus a
  user status lifecycle (Pending Onboarding, Active, Deactivated)
  enforced server-side.
- **Service-desk taxonomy**: ITIL-aligned `TicketType` plus an org-
  configurable Department → Category → Subcategory tree, modeled as
  real relational tables rather than a generic reference-data table,
  a deliberate trade-off explained in the architecture doc.
- **Applied AI**: ticket triage across all four classification
  dimensions, reply suggestions, and summarization, run asynchronously
  so AI latency never blocks the request path.

It's deliberately scoped beyond a CRUD demo, built to double as
hands-on practice for Azure/AI-200 concepts (containerized deployment,
managed identity, vector search, event-driven AI jobs).

---

## 2. Goals

- Ship a live, deployed, portfolio-ready application, not just
  local-only code
- Demonstrate real architectural judgment: multi-tenancy with
  tenant context derived from the signed-in user, RBAC
  enforced at the API layer, async/event-driven design, security
  (managed identity auth, no stored credentials)
- Demonstrate a realistic ITSM ticket taxonomy (type, department,
  category, subcategory) that models how real service desks actually
  classify and route work, not a single flat category tag
- Integrate AI meaningfully (triage across the full taxonomy, reply
  suggestions, summarization), not as a bolted-on gimmick
- Produce a codebase and README that reads as "this person could merge
  into our existing engineering flow"

**Non-goals (explicitly out of scope for this project):**
- Billing/payments
- External customer-facing support portal, per-tenant branding, and
  custom domain hosting; see Section 7 for the reasoning
- Mobile native apps
- SLA/escalation automation beyond a basic sentiment flag
- Supporting non-English languages

---

## 3. User Roles

| Role | Who | How they're provisioned |
|---|---|---|
| **Owner** | First person at a company to sign up; full control | Bootstrap (signs in with no invite, then creates the org) or promoted by another Owner |
| **Admin** | Manages team, settings, domains, taxonomy; sees all tickets | Invited by an Owner/Admin |
| **Specialist** | A member of an internal service team (IT support, HR advisor, facilities) who works and resolves tickets routed to that team | Invited by an Owner/Admin |
| **Requester** | Any other person in the org (Sales, Finance, etc.) raising tickets to a service team | Invited by an Owner/Admin (same mechanism as staff, since requesters are colleagues, not external customers) |
| *(separate entity, not a tenant role)* **PlatformUser** | The operator's own internal staff needing cross-org access (support/ops/platform admin) | Provisioned out of band, authenticated via a separate locked-down Entra ID app registration; access to any specific org's data requires an explicit, time-boxed, audited `PlatformAccessSession`, never a standing permission |
| *(internal status)* **Pending Onboarding** | Signed in with no invite; has no org yet | Automatic; resolved when they create an org (`POST /organizations/bootstrap`) and become its Owner |
| *(internal status)* **Deactivated** | Any role, soft-removed from the org | Set via `DELETE /users/{userId}` (Owner only); preserves ticket/comment history, revokes access |

Full permission matrix (ticket visibility, org settings, user management)
is defined separately in the architecture doc; this PRD tracks roles at
the feature level only.

---

## 4. MVP Scope: Feature List

Grouped by priority. **P0 = must ship for this to be a credible demo. P1
= strongly desired, build if time allows. P2 = stretch, "nice to have
before final polish."**

### P0 (Core platform, non-negotiable)
- [ ] Org sign-up / bootstrap flow (first user becomes Owner)
- [ ] Invite flow (email + role, invite-gated join, expiring), applying uniformly to Admin/Specialist/Requester; Owner is never granted by invite
- [ ] Authentication via Microsoft Entra ID External ID (no stored passwords)
- [ ] RBAC enforcement at the API layer (not just hidden UI): requester sees own tickets only, specialist sees assigned/team, admin/owner sees all. Org context is always derived server-side from the authenticated token, never accepted as a client-supplied parameter, so cross-org data leakage is architecturally prevented, not just permission-checked
- [ ] Ticket CRUD: create, view, update status/priority/assignment
- [ ] Ticket taxonomy: `TicketType` (ITIL-aligned) plus org-configurable Department/Category/Subcategory with full CRUD. This is core to the product's premise (proper routing across departments), not a stretch feature
- [ ] Comments on tickets, including internal-notes-only-visible-to-staff
- [ ] Responsive frontend covering: login, ticket list, ticket detail, create ticket, basic admin user list, taxonomy management screen

### P1 (Differentiators)
- [ ] Real-time ticket/comment updates (WebSockets)
- [ ] AI ticket classification on creation (type, department, category, subcategory, priority, sentiment: the full taxonomy, not just a flat category tag)
- [ ] AI "suggest a reply" for specialists
- [ ] AI thread summarization for long tickets
- [ ] Admin analytics dashboard (tickets by status/department, avg resolution time, specialist load)
- [ ] Email notifications (Azure Communication Services Email, triggered by a dedicated Function subscribed to Event Grid `ticket.*` events; suppressed when the recipient is already connected via WebSocket to avoid double-notifying; covers status changes, specialist replies, ticket assignment, and invites; no user-configurable preferences in v1)

### P2 (Stretch)
- [ ] Semantic "similar past tickets" search via pgvector
- [ ] Domain verification self-serve UI (DNS TXT check) with clear pending/verified states. Not used for sign-in; reserved for a future "verified org" badge
- [ ] External collaborator access: an invited outsider (e.g. a supplier's engineer) who can see and reply on only the specific tickets they are attached to, never internal notes. Needs its own role and a ticket-level access rule
- [ ] Platform-level super user (PlatformUser + PlatformAccessSession): schema and API design fully specified in the architecture doc. Full implementation (admin console, reason-capture UI, org-facing access-transparency dashboard) is stretch; the design itself, not a polished UI around it, is what matters for this project's scope
- [ ] Cosmos DB vector-search side-by-side implementation (exam practice, not core to the app)
- [ ] Dark mode
- [ ] Playwright end-to-end test suite

---

## 5. Key User Flows

**Owner bootstrap:** visits `app.opsflow.com` → signs in via Entra ID
(new account) → no invite → user created as `PENDING_ONBOARDING` with
no org → onboarding screen: types the company name and picks a handle,
a short unique name such as `acme` (`POST /organizations/bootstrap`) →
org
created, becomes its ACTIVE Owner → lands on an empty dashboard,
prompted to invite teammates, configure org settings, and set up an
initial department/category taxonomy. If the handle is taken, they
pick another. If a colleague already created an org for the same
company email domain, they are told to ask that colleague for an invite
instead. The onboarding screen also tells anyone joining an existing
company to ask their admin for an invite.

**Invited user (Admin/Specialist/Requester; Owner is never granted
by invite):** an ACTIVE Owner or Admin creates an invite (email + role,
with an expiry) → the person receives the invite email → clicks link →
signs in via Entra ID → `/auth/session` matches the unexpired pending
invite for their email → joins with the assigned role immediately, and
the invite is marked accepted → lands on a ticket view scoped to their
role: their own tickets (Requester), their team's queue (Specialist),
or everything in the org (Admin).

**Returning user:** signs in → `/auth/session` finds their existing
record and returns it unchanged → lands where their status points:
dashboard (ACTIVE), or onboarding (PENDING_ONBOARDING, still has no
org).

**Deactivated user:** signs in → `/auth/session` refuses with 403
`ACCOUNT_DEACTIVATED` → no session is established and no organization
data is returned; their tickets and comments stay in place.

**Requester submitting a ticket:** logs in (same login as everyone
else) → creates a ticket, optionally picking a department directly, or
leaving it for AI to suggest → AI classifies the ticket in the
background (type, department, category, subcategory, priority,
sentiment) → sees ticket status update in real time as a specialist
responds.

**Specialist handling a ticket:** opens assigned ticket → sees AI-suggested
classification across all four taxonomy dimensions (editable, a
manual edit writes a new `TicketClassification` row with
`source: MANUAL`) → reads AI thread summary if the thread is long →
uses "suggest reply" for a draft response → edits and sends → requester
sees the update live.

---

## 6. Success Criteria (definition of "done" for the portfolio goal)

- Deployed and publicly accessible with a working demo account for each role
- README includes architecture diagram, setup steps, and a 2-3 minute demo video
- RBAC and tenant isolation are demonstrably enforced, verified at the
  API layer (not just hidden in the UI), across at least two
  simultaneously-existing demo organizations:
  - A Requester cannot access another org's tickets, or another
    requester's tickets within their own org
  - A staff member from Org A cannot access Org B's tickets even with a
    valid, correctly-scoped token
  - The invite flow is demonstrated end-to-end: an Admin invites a
    colleague, who signs in at the shared address and lands directly in
    the right organization with the invited role
  - The ticket taxonomy is demonstrably org-specific: two demo orgs
    with different department/category sets, confirming neither leaks
    into the other
- At least the P0 list fully complete; P1 AI features functional even if not exhaustive
- Deployment pipeline exists (CI runs tests/lint on PR, deploy on merge to main)
- Can explain, in an interview, every major architectural decision and
  its trade-off (why Entra ID over custom auth, why one shared app
  address with tenancy taken from the user, why joining is invite-only,
  why tenancy is never inferred from an email domain,
  why Service Bus over inline AI calls, why the scope is
  internal B2B only, why Department/Category/Subcategory are
  real tables rather than a generic reference-data table, etc.)

---

## 7. Decisions

- [x] **Scope: internal B2B service desk only.** External
  customer-facing support is dominated by cheap, deeply-integrated
  incumbents (Gorgias for e-commerce, Zendesk generally) whose value
  comes from commerce-platform integration this project doesn't build;
  a generic ticketing tool wouldn't compete for that customer. Internal
  ITSM is the less saturated, more differentiated angle and exercises
  every core architectural pattern (multi-tenancy, RBAC, async AI,
  event-driven notifications). Consequently there is no public customer
  self-service flow, no custom-domain hosting and no per-tenant
  branding: nothing needs to look like the tenant's brand or be served
  from the tenant's own domain.
- [x] **Role model: four roles, named for the job.** Owner, Admin,
  Specialist and Requester describe what a person does in the service
  desk, not their employment type: a contractor who raises tickets is a
  Requester, and a contractor on the IT team who works tickets is a
  Specialist. "Specialist" is used rather than the help-desk term
  "agent" to avoid confusion with the product's AI features.
  Requesters are colleagues, not external customers, so they're
  provisioned through the same invite flow as everyone
  else. Ticket-scoped access for outsiders is a separate capability
  (P2) that will get its own role when built.
- [x] **Platform-level super user: separate `PlatformUser` entity, not
  a `SUPER_ADMIN` role value.** Every tenant role is scoped to exactly
  one `organizationId`, which is the mechanism the entire tenant-
  isolation guarantee depends on. A role needing cross-org reach would
  either need a fake `organizationId` or scattered "skip the org
  filter for this role" checks across every endpoint, undermining
  structural isolation for the sake of one special case. Instead:
  `PlatformUser` has no `organizationId` at all, authenticates through
  a separate locked-down Entra ID app registration, and any access to
  a specific org's data requires an explicit `PlatformAccessSession`
  (stated reason, time-boxed, auditable, and visible to the org's own
  Owner) rather than a standing permission. Full implementation is
  P2/stretch; the design is fully specified now.
- [x] **Ticket taxonomy: real Department/Category/Subcategory tables,
  not a generic `RefData` reference table.** A single self-referencing
  reference-data table would give one CRUD implementation and easy
  extension to new types; three real Prisma-backed entities are used
  instead because the hierarchy is
  fixed and known (always exactly Department → Category → Subcategory,
  matching ITIL/service-desk best practice of capping category depth at
  two levels). RefData's main advantage doesn't apply to a shape that
  doesn't grow, and real foreign keys let Postgres enforce "a Category's
  parent must be a Department" for free, instead of that becoming
  application-level validation maintained by hand.
- [x] **One app address; tenancy comes from the user.** Every
  organization uses `app.opsflow.com` (the marketing site is
  `opsflow.com`). After sign-in, the API loads the user's record and
  every query is scoped to that record's organization; the URL and
  request parameters never select an organization. This keeps
  isolation in one place, and avoids wildcard DNS and certificates,
  cross-subdomain cookies, and per-tenant sign-in redirect addresses
  (Entra ID does not accept wildcard redirect URIs). The header shows
  the organization's name so people know whose workspace they are in.
- [x] **Organizations have a handle.** A short, unique name chosen at
  creation (e.g. `acme`): lowercase letters, digits and hyphens, 3–40
  characters. It is an identifier, not part of a URL, and is available
  for future uses such as readable links or "request to join by
  handle".
- [x] **Joining is invite-only (first version).** A person joins an
  existing organization only through an invite; someone without one
  can only create a new organization. Tenancy is never inferred from
  an email domain. A "request to join by handle" flow, with
  Admin/Owner approval, can be added later if customers ask for it.
- [x] **A user belongs to one organization.** Each identity maps to one
  user record with one `organizationId`. Someone working for two
  customer organizations needs two accounts. Supporting several would
  need an organization-membership table and a switcher in the header.
- [x] **Sign-in resolution order.** On every sign-in the API checks, in
  order: an existing user (returned as-is; DEACTIVATED is refused with
  403), then an unexpired pending invite for the email (joins ACTIVE
  with the invited role), and otherwise creates a PENDING_ONBOARDING
  user with no organization. An invite is checked first and unconditionally
  because it is the strongest signal that a person belongs to an org.
  The user row is created on the first sign-in so that every
  authenticated session is backed by a real record.
- [x] **Organization creation is an explicit second step.** A
  PENDING_ONBOARDING user names their company and picks a handle
  (`POST /organizations/bootstrap`); the backend never derives these
  from personal sign-up details. In the same transaction the org is
  created, the user becomes its ACTIVE Owner, and the owner's email
  domain is registered as an unverified `OrganizationDomain`.
- [x] **`OrganizationDomain` is a uniqueness guard.** Each domain belongs
  to at most one organization, so a second person from the same company
  bootstrapping moments later gets a 409 and is asked to get an invite
  from a colleague, rather than creating a duplicate org or being
  silently joined to one they didn't ask for. Free email providers
  (gmail.com, outlook.com, etc.) are never registered, since they are
  shared by unrelated people. DNS-TXT verification of a domain is a
  reserved capability (e.g. a future "verified org" badge) and is not
  used for sign-in.
- [x] **Ownership.** An organization may have several Owners and always
  keeps at least one ACTIVE Owner. OWNER is obtained only by creating
  the organization or by being promoted by an existing Owner. It is
  never granted by invite, and an Admin can neither grant
  OWNER nor change an Owner's role, so an Admin cannot escalate to
  ownership. The last ACTIVE Owner cannot be demoted or deactivated
  (including by themselves) until another Owner exists.
- [x] **AI provider:** Azure OpenAI, for ticket classification, reply
  suggestions, and thread summarization. Chosen over the direct OpenAI
  API for two reasons: it's closer to how enterprises actually deploy
  OpenAI's models at scale (through Azure's compliance/data-residency
  layer, which is the more common access path for large organizations
  despite the underlying model being identical either way), and it keeps
  every AI call inside Key Vault/Managed Identity's security boundary
  alongside the rest of the Azure stack, restoring full alignment with
  the AI-200 exam domains.
- [x] **Notifications:** Azure Communication Services Email, triggered by
  a dedicated Azure Function subscribed to widened `ticket.*` Event Grid
  events, separate from the summarization Function. Suppressed when the
  recipient is already connected via WebSocket to the relevant room, to
  avoid double-notifying someone actively watching. Chosen over
  SendGrid/Resend for consistency with the rest of the Azure-native
  stack (Managed Identity/Key Vault auth), at the cost of some setup
  simplicity SendGrid/Resend would have offered instead. No
  `NotificationPreference` (per-user opt-out) table in v1, fixed
  defaults per event type.
- [ ] Ticket SLA/escalation rules: explicitly out of MVP scope, but worth a one-line note on whether it's a documented "future work" item in the README
