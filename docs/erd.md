# AI Helpdesk Platform — Database ERD

Data model for the API defined in `packages/dtos/openapi.yaml`. Key
shapes: organizations as the tenant boundary; users with an
Entra ID identity, a role (Owner, Admin, Specialist, Requester) and
a status lifecycle; invites as the main way into an org; an
ITIL-aligned ticket taxonomy (Department → Category → Subcategory, plus
`TicketType`); and a platform-level super user (`PlatformUser` +
`PlatformAccessSession`) as a deliberately separate identity concept,
not a tenant role.

```mermaid
erDiagram
    ORGANIZATION ||--o{ USER : "has many"
    ORGANIZATION ||--o{ INVITE : "has many"
    ORGANIZATION ||--o{ TICKET : "has many"
    ORGANIZATION ||--o{ ORGANIZATION_DOMAIN : "has many"
    ORGANIZATION ||--o{ NOTIFICATION : "has many"
    ORGANIZATION ||--o{ DEPARTMENT : "has many"
    ORGANIZATION ||--o{ PLATFORM_ACCESS_SESSION : "has many"

    PLATFORM_USER ||--o{ PLATFORM_ACCESS_SESSION : "opens"
    PLATFORM_ACCESS_SESSION ||--o{ TICKET_ACTIVITY : "attributed (optional)"

    USER ||--o{ TICKET : "createdBy"
    USER ||--o{ TICKET : "assignedTo (current, optional)"
    USER ||--o{ COMMENT : "authorUserId"
    USER ||--o{ INVITE : "invitedByUserId (optional)"
    USER ||--o{ TICKET_ACTIVITY : "actorUserId (optional)"
    USER ||--o{ TICKET_ASSIGNMENT : "assigneeUserId"
    USER ||--o{ TICKET_ASSIGNMENT : "assignedByUserId (optional)"
    USER ||--o{ NOTIFICATION : "recipient (userId)"

    DEPARTMENT ||--o{ CATEGORY : "has many"
    CATEGORY ||--o{ SUBCATEGORY : "has many"
    DEPARTMENT ||--o{ TICKET : "current departmentId (optional)"
    CATEGORY ||--o{ TICKET : "current categoryId (optional)"
    SUBCATEGORY ||--o{ TICKET : "current subcategoryId (optional)"
    DEPARTMENT ||--o{ TICKET_CLASSIFICATION : "referenced (optional)"
    CATEGORY ||--o{ TICKET_CLASSIFICATION : "referenced (optional)"
    SUBCATEGORY ||--o{ TICKET_CLASSIFICATION : "referenced (optional)"

    TICKET ||--o{ COMMENT : "has many"
    TICKET ||--o{ TICKET_ACTIVITY : "has many"
    TICKET ||--o{ TICKET_ASSIGNMENT : "has many"
    TICKET ||--o{ TICKET_SUMMARY : "has many (history)"
    TICKET ||--o{ TICKET_CLASSIFICATION : "has many (history)"
    TICKET ||--o| NOTIFICATION : "relatedTicketId (optional)"

    ORGANIZATION {
        uuid id PK
        text name
        text handle "unique, e.g. acme"
        text supportEmail
        timestamp createdAt
        timestamp updatedAt
    }

    USER {
        uuid id PK
        uuid organizationId FK "nullable, null only while PENDING_ONBOARDING"
        text identityProvider
        text externalId
        text name
        text email
        text role "nullable: OWNER, ADMIN, SPECIALIST, REQUESTER"
        text status "PENDING_ONBOARDING, ACTIVE, DEACTIVATED"
        timestamp createdAt
    }

    INVITE {
        uuid id PK
        uuid organizationId FK
        text email
        text role "never OWNER (enforced by the API)"
        text status "PENDING, ACCEPTED, REVOKED, EXPIRED"
        uuid invitedByUserId FK "nullable"
        timestamp expiresAt
        timestamp createdAt
        timestamp acceptedAt "nullable"
    }

    ORGANIZATION_DOMAIN {
        uuid id PK
        uuid organizationId FK
        text domain "unique per org; unique platform-wide only when verified"
        boolean verified
        text verificationToken
        timestamp verifiedAt "nullable"
        timestamp createdAt
        timestamp updatedAt
    }

    DEPARTMENT {
        uuid id PK
        uuid organizationId FK
        text name
        boolean isActive
        timestamp createdAt
        timestamp updatedAt
    }

    CATEGORY {
        uuid id PK
        uuid departmentId FK
        text name
        boolean isActive
        timestamp createdAt
        timestamp updatedAt
    }

    SUBCATEGORY {
        uuid id PK
        uuid categoryId FK
        text name
        boolean isActive
        timestamp createdAt
        timestamp updatedAt
    }

    TICKET {
        uuid id PK
        uuid organizationId FK
        text title
        text description
        text status
        text priority
        text type "INCIDENT, SERVICE_REQUEST, PROBLEM, CHANGE"
        uuid departmentId FK "nullable, current value"
        uuid categoryId FK "nullable, current value"
        uuid subcategoryId FK "nullable, current value"
        text sentiment
        uuid createdById FK
        uuid assignedToId FK "nullable, current assignee"
        timestamp createdAt
        timestamp updatedAt
    }

    COMMENT {
        uuid id PK
        uuid ticketId FK
        uuid authorUserId FK
        text body
        boolean isInternalNote
        timestamp createdAt
    }

    TICKET_ACTIVITY {
        uuid id PK
        uuid ticketId FK
        uuid actorUserId FK "nullable, null if system-driven"
        uuid platformAccessSessionId FK "nullable, set if a PlatformUser made this change"
        text type "STATUS_CHANGED, PRIORITY_CHANGED, ASSIGNED, TYPE_CHANGED, DEPARTMENT_CHANGED, CATEGORY_CHANGED"
        text fromValue "nullable"
        text toValue
        jsonb metadata
        timestamp createdAt
    }

    TICKET_ASSIGNMENT {
        uuid id PK
        uuid ticketId FK
        uuid assigneeUserId FK "nullable, null represents an unassignment event"
        uuid assignedByUserId FK "nullable, null if automated"
        timestamp assignedAt
        text note "nullable"
    }

    TICKET_SUMMARY {
        uuid id PK
        uuid ticketId FK
        text summary
        text keyPoints "array, persisted alongside summary"
        text model
        timestamp createdAt
    }

    TICKET_CLASSIFICATION {
        uuid id PK
        uuid ticketId FK
        text type
        uuid departmentId FK "nullable"
        uuid categoryId FK "nullable"
        uuid subcategoryId FK "nullable"
        text priority
        text sentiment
        text source "AI or MANUAL"
        boolean shouldEscalate
        timestamp createdAt
    }

    NOTIFICATION {
        uuid id PK
        uuid userId FK
        uuid organizationId FK
        uuid relatedTicketId FK "nullable"
        text type
        text channel
        text status
        timestamp sentAt "nullable"
        timestamp createdAt
    }

    PLATFORM_USER {
        uuid id PK
        text identityProvider
        text externalId
        text email
        text name
        text role "PLATFORM_SUPPORT, PLATFORM_ADMIN"
        timestamp createdAt
    }

    PLATFORM_ACCESS_SESSION {
        uuid id PK
        uuid platformUserId FK
        uuid organizationId FK
        text reason
        timestamp startedAt
        timestamp endedAt "nullable, null while active"
    }
```

**Unassignment is representable, not just assignment.** Both
`Ticket.assignedToId` and `TicketAssignment.assigneeUserId` are
nullable — setting `assignedToId: null` via `PATCH /tickets/{ticketId}`
unassigns a ticket and writes a `TicketAssignment` row with
`assigneeUserId: null`, so "this ticket was unassigned, by whom, when"
has a real place in the history table rather than being an
unrepresentable state.

**`OrganizationDomain.domain` is unique platform-wide only once
verified.** A partial unique index (`UNIQUE (domain) WHERE verified`)
lets any number of organizations hold a domain unverified, but only one
hold it verified; `(organizationId, domain)` is also unique. An
unverified record proves nothing (only that someone with an email
there signed up first), so it blocks nobody: otherwise a contractor
trying the app, or the first user of a regional provider missing from
the free-email list, would lock a domain for everyone else. Once an
organization proves ownership with the DNS-TXT check,
`POST /organizations/bootstrap` refuses that domain with **409**
`DOMAIN_CLAIMED`, and new people from the company ask that
organization for an invite. Organizations already holding the domain
unverified keep working; verification never moves or removes another
organization's data. Free email providers (gmail.com etc.) are never
registered. Domains are not used to sign anyone in.

**`Organization.handle` is an identifier, not an address.** Every
organization uses the same app URL; the organization for a request is
always the signed-in user's `organizationId`. The handle is a short,
unique name chosen at creation.

**`User.organizationId` is null only while `PENDING_ONBOARDING`.** A
first sign-in with no invite creates the User row
immediately, without an org, so every authenticated session is backed
by a real row. `POST /organizations/bootstrap` then creates the org and
sets `organizationId`, `role: OWNER` and `status: ACTIVE` in one
transaction. Every other status always has an org. See
[auth-flow.md](./auth-flow.md) for the full sign-in flow.

## Design notes

**`PlatformUser` has no `organizationId`, deliberately.** Every other
role in this schema is scoped to exactly one org, which is the
structural mechanism the entire tenant-isolation guarantee depends on.
A platform-level super user was specifically *not* added as another
`Role` value on `User` — that would either need a fake `organizationId`
or scattered "skip the org filter for this role" checks across every
endpoint, undermining the guarantee for one special case. Instead
`PlatformUser` is a genuinely separate table with no tenant
relationship at all, and `PlatformAccessSession` is the only bridge
between a platform user and any specific org's data: explicit, time-
boxed, reason-stated, and auditable, never a standing permission.

**No branding or hosting data.** This product is an internal service
desk, not an external customer portal: nothing needs to look like the
tenant's brand or be served from the tenant's own domain, so there are
no branding tables and `OrganizationDomain` carries no hosting state.
See the PRD's Section 7.

**`Department` → `Category` → `Subcategory` are real tables, not a
generic `RefData` reference table.** This was a deliberate trade-off,
not a default: a single self-referencing reference-data table would
mean one CRUD implementation instead of three, and effortless
extensibility to new classification types. But the hierarchy here is
fixed and known at design time (always exactly this three-level shape,
per standard ITIL/service-desk taxonomy practice of capping category
depth at two levels beneath a department), so that extensibility
advantage doesn't apply. What real tables buy instead: Postgres itself
enforces "a Category's parent must be a Department," a constraint a
generic polymorphic table can't express without hand-written
application-level validation.

**`TicketType` stays a fixed global enum, while Department/Category/
Subcategory are org-scoped.** The distinction: `TicketType` carries
real behavior the app's logic depends on (SLA/workflow assumptions),
so every org shares the same fixed set. Department/Category/Subcategory
are just labels the app treats as opaque, and those genuinely vary
company to company, which is exactly the case where per-org
configurability earns its schema complexity.

**Current-value-plus-history, used twice.** `Ticket.assignedToId` holds
the current assignee for fast reads; `TicketAssignment` is the full
audit trail. `Ticket.departmentId/categoryId/subcategoryId` hold the
current classification for fast reads; `TicketClassification` is the
full history of how that classification was set, including whether AI
proposed it (`source: AI`) or a human overrode it (`source: MANUAL`).
Both pairs follow the same pattern deliberately.

**Roles are a single enum on `User`, scoped by `organizationId`.** A
role is meaningful only together with the user's organization: an
`ADMIN` is an admin of that one org. What a role may do is enforced in
the API; the schema only stores it. Which team a `SPECIALIST` belongs
to is not yet modelled: "sees their team's tickets" will need a
specialist ↔ department membership table.
