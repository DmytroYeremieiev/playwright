# Backend — a modular monolith one developer and an agent can carry

> Written for a TypeScript service on PostgreSQL (the outbox with
> `SKIP LOCKED`, `LISTEN/NOTIFY`, row-level security). The modular
> monolith, the five layers, the invariants and the idempotency
> contract transfer to another language or database; the mechanics
> named here do not.

One deployable, one database and strict module boundaries keep the system
manageable by one developer and an agent. Every module has the same five
logical responsibilities; its physical layout may be compact or expanded.
The import rules and tests stay the same in either layout. The layers map
onto the testing pyramid ([testing.md](testing.md)) the same way the UI
layers do ([ui.md](ui.md)).

## The shape

### One deployable with roles

The same build runs as `api` (HTTP) and `worker` (jobs and the outbox),
chosen by an entrypoint flag. On day one both run in one process; when
load demands, they are separate replicas of the same image. Scaling is
stateless replicas behind the proxy plus Postgres (connection pool,
then read replicas), and nothing else until a measurement asks for it.

### Modules by business area

`modules/<area>/` — menu, ordering, billing, reservations, identity —
not folders by technical kind. Each module:

- **owns its tables.** No other module reads or writes them; it asks
  the owning module through its public index (`modules/<area>/index.ts`
  exports use cases, events and read models, nothing else).
- **preserves the five logical responsibilities** below. Use compact
  files for a small module; split into directories when that helps readers.
  Its README and boundary checks record how those roles map to files.
- **talks to other modules in-process** through the index for queries
  and through events for anything that happens after a change.

A **shared kernel** holds what every module needs and no business rule:
tenant context, identifiers, money, the clock port, the shared API types
and the response envelope. If a shared-kernel file grows a business
rule, it belongs in a module.

### The five layers inside a module

| # | Layer | Owns | May import outside its layer | Test level |
|---|---|---|---|---|
| 1 | **Transport** | HTTP handlers: parse, validate, apply the session and tenant guard, call ONE use case, wrap the result in the response envelope | 2, the shared types | API contract tests against the shared types, through the real router |
| 2 | **Use cases** | one operation each: open the transaction, load through ports, call the domain, save, record events and jobs in the outbox | 3, 4 | integration with a real database (a transaction rolled back per test, or a template database) |
| 3 | **Domain** | entities, state machines, predicates, policies — plain TypeScript with no I/O, no framework, no ORM, no clock it did not receive as a value | the shared kernel | **unit** — the largest layer; where the plan's worked examples become tests |
| 4 | **Ports** | the interfaces the use cases need: repository, clock, identifier source, mailer, payment provider | the domain's types | none; they are types |
| 5 | **Adapters** | the Drizzle (or equivalent) repositories, the outside services, the queue | 4, the database schema | integration against the real thing on the isolated stack; contract tests for outside services |

Files in the same layer and module may import one another: a domain
entity may import a predicate from its own domain. Crossing a module
boundary still requires that module's public index; sharing a layer
does not grant access to another module's internals.

The table governs imports between layers. The dependency rule points
inward only: transport → use cases → domain;
adapters implement ports and are wired in at the entrypoint. The domain
never imports adapters or framework I/O, and never sees a row, a request
or the wall clock. Enforced by the same
import-boundary lint the UI uses, with the module index as the only
cross-module import allowed: `seed/tooling/check-boundaries.mjs`, whose
`lint.config.json` encodes this table for the compact and expanded
layouts and refuses any other edge or any cross-module import that is
not the index.

### Compact and expanded layouts

A small module may use this layout:

```text
modules/reservations/
  index.ts        public use cases, events and read models
  transport.ts    request validation and authorization
  operations.ts   use cases and their port interfaces
  rules.ts        pure domain rules and invariants
  repository.ts   database adapter
```

Port interfaces may live beside their consumer. An adapter may import only
those port **types** from `operations.ts`; this does not permit importing or
calling its use-case implementations. Operations receive their adapters
through the ports; they do not import `repository.ts`. Entrypoint wiring
still supplies concrete adapters. Other external integrations get adapters
as needed, and schema definitions remain outside the pure domain.

For a larger module, use `transport/`, `use-cases/`, `domain/`, `ports/` and
`adapters/` as the reference layout. Either choice must enforce the table's
logical import boundaries, including type-only port imports when colocated.
Record the mapping in the module README and configure boundary checks for
it before accepting that layout. If the checks cannot distinguish permitted
port-type imports from forbidden runtime imports, keep ports in their own
file or directory. Compact layout never permits unscoped queries, rules in
handlers, access to another module's tables or a weaker test contract.

### What each kind of change touches

| Change | Touches | Untouched |
|---|---|---|
| a business rule | layer 3 and its unit tests | transport, adapters, other modules |
| a new endpoint for an existing operation | layer 1 | everything below |
| the database library | layer 5 | domain and use cases; their tests hold |
| an outside service swap (payments, mail) | the adapter and its contract test | the port and every caller |
| extracting a module into a service | its transport and the outbox publisher | the module's internals, the other modules' calls (now over the network) |

## Events and jobs: the outbox

A use case writes its changes AND the events and jobs they imply in one
transaction, into an `outbox` table. The worker reads the outbox and
delivers: in-process subscribers in other modules, a notification, a
snapshot rebuild, an expiry. Nothing is published from inside a request.

- **Why an outbox and not a broker.** Publishing from the request after
  the commit loses the event when the process dies in between;
  publishing before the commit announces something that may roll back.
  The outbox makes the event part of the change. It is also the piece
  that cannot be added later without touching every use case, and the
  piece that makes extracting a module into a service a transport
  change rather than a rewrite.
- **Jobs** (scheduled or deferred work) are rows in a `jobs` table
  claimed with `SELECT … FOR UPDATE SKIP LOCKED`; a small library or
  sixty lines of your own. No message broker until the measurement
  says so.
- **Live updates** to clients (server-sent events, websockets) come
  from one process now; when replicas exceed one, Postgres
  `LISTEN/NOTIFY` can wake each replica to read durable state. A
  notification is not durable delivery: disconnected listeners miss it,
  and identical notifications in one transaction can be combined.
  Commit `LISTEN` before reading the initial authoritative snapshot or
  catching up from a durable cursor. On reconnect, subscribe again and
  reconcile from durable state; clients also refresh or resume from a
  cursor. If a cursor has expired, send a fresh snapshot. Authorize each
  read for its tenant and user. Test missed and duplicate notifications
  and reconnects; the outbox or stored state remains the source of truth.
  This follows PostgreSQL's [LISTEN startup sequence](https://www.postgresql.org/docs/current/sql-listen.html)
  and [NOTIFY delivery rules](https://www.postgresql.org/docs/current/sql-notify.html).
- Every subscriber is **idempotent** — running it twice leaves the same
  result as running it once. Delivery can repeat (the worker may die
  between delivering and marking delivered), so a handler must be safe
  to run again.

## Cross-cutting rules

- **Tenant scope at every layer.** Tenant-owned rows carry the tenant
  key; the guard in layer 1 resolves the tenant once and injects it
  into the use case's context; repositories take the tenant from that
  context and cannot run an unscoped query. For PostgreSQL, introduce
  row-level security (RLS) with the first tenant-owned tables, alongside
  application authorization; the seed package `seed/packages/db` carries
  that first migration, enabled and forced, with the composite foreign
  key and the `withTenant` transaction helper, and its tests run under
  the application role. Test allowed and refused access using the
  actual application role and pooled-connection tenant context, not a
  privileged test role. The application role must not be a superuser or
  have `BYPASSRLS`; keep table ownership with a separate migration role
  (or force RLS for an owning role). Include cross-tenant foreign-key
  references and context reuse in the isolation checks. RLS does not
  replace per-operation permission checks, and database policies do not
  protect files, exports or caches by themselves.
- **Idempotency on every mutation.** The client sends a key with each
  mutating request; the use case stores the key with the outcome and
  returns the stored outcome on a repeat. This is the backend half of
  the UI rule that an uncertain mutation is never retried blindly. The
  contract has five parts, and a module's README states each:
  - **scope** — a key is unique per tenant, per acting user and per
    operation; the same key on another operation or from another user
    is a different key;
  - **payload mismatch** — a repeat with the same key but a different
    request body is refused with a conflict error, never silently
    answered from the store;
  - **concurrency** — two requests with the same key at the same time
    execute once: the second waits for, or is refused until, the
    first's outcome is stored (a unique constraint on the key makes
    this atomic);
  - **retention** — stored outcomes expire after a stated window
    (24 hours is the usual default); a repeat after expiry is a new
    request, still subject to the durable business identity below;
  - **authorization** — a stored outcome is replayed only to the same
    tenant and user that produced it, after the same permission check.
- **One transaction per use case**, opened in layer 2, never in the
  domain and never spanning a call to an outside service.
- **Validation at the edge, invariants in the domain.** Transport
  validates shape (types, required fields); the domain enforces meaning
  (a bill cannot settle twice) with named predicates
  ([code.md](code.md#named-predicates-over-inline-conditions)).
- **Errors are values the envelope knows.** The domain returns typed
  outcomes; transport maps them to the response envelope's error codes;
  nothing throws across a layer boundary except a defect.
- **Configuration and secrets** per [configuration.md](configuration.md):
  one package reads the environment, one file with a section per
  environment chosen by `APP_ENV`, validated at boot; secrets by name.

### Durable operation identity

A request key identifies a replayable request; it does not define whether a
payment, reservation or other one-time business effect may happen again.
Expiry of a stored response is not permission to repeat that effect. Before
introducing a consequential effect, specify its durable operation identity,
tenant scope, permitted state transitions and uniqueness constraints.
Distinguish a late duplicate from a legitimate new operation using approved
examples, including repeats after the request-key retention window.

Specify retention for durable operation records, and provider-event identity
and deduplication retention where events can repeat. Choose each retention
period from the actual redelivery, reconciliation and business requirements;
do not assume the request cache's lifetime is enough.
Keep the accepted inputs and policy identity needed to explain the effect,
subject to the [data lifecycle](operations.md#data-lifecycle-and-operational-access).

Enforce local uniqueness and transitions in the use-case transaction, with
events and jobs in the same outbox transaction. Give external effects a stable
operation identity using the provider's supported mechanism. If a timeout or
interruption leaves the outcome uncertain, investigate or reconcile against
authoritative state before repeating it; if safe reconciliation is unavailable,
stop for controlled resolution. Finite retries alone are not a safety proof.
Do not hold a database transaction across the external call. Subscribers remain
idempotent, and replaying or inspecting an outcome still requires current
tenant and user authorization.

## Data contracts

Before the first affected feature, put these choices and worked examples in
its approved plan, with durable decisions in the decision log. The owning
module README describes the implemented contract and links those rulings.
Independent tests derive expected results from approved examples, never from
implementation output. Apply only the rows relevant to the feature.

| Data | Specify before implementation |
|---|---|
| Money | Currency, numeric representation and precision, valid ranges, rounding rule and where it applies in the calculation. Define conversion and aggregation boundaries when present; preserve the accepted amount and policy for later explanation. The seed lint `seed/tooling/check-money-types.mjs` refuses floating-point types and rounding helpers under the configured money paths. |
| Time | Which values are instants and which are local business dates or times; the authoritative timezone and rules for missing or ambiguous local times during daylight-saving changes. Define period boundaries and expiry semantics from approved examples. |
| Analytics and historical reports | Source identity, effective period, ingestion time, units, currency and calculation version; how missing, stale and corrected data are represented and handled. Missing data is not zero unless the approved contract says so. |

Retain enough accepted inputs, source versions and calculation/policy identity
to explain a historical quote or reproduce a report under the approved
retention and access policy. Define what a correction changes and what remains
the original accepted result; never silently recalculate history using today's
rules. If retention limits reproducibility, state that limit in the approved
contract. Operational retention and deletion follow
[operations.md](operations.md#data-lifecycle-and-operational-access).

The template supplies no universal accounting, refund, booking or freshness
policy. Resolve those choices with the owner before tests and implementation;
do not add a ledger, reporting pipeline or unused infrastructure merely to
fill this table.

## Invariants

An **invariant** is a statement about an entity or the system that must
be true in every state it can reach, before and after every operation:
"a bill's total equals the sum of its lines", "at most one open visit
per table", "every tenant-owned row carries a tenant id". A
precondition holds before one operation and a postcondition after it;
an invariant holds always. Invariants are the strongest independent
specification there is, because they are stated without reference to
any path through the code; a test derived from one cannot share an
implementation's wrong assumption about a path.

The seed package `seed/packages/db` carries two worked instances: the
ledger's balance (every entry's lines sum to zero, guarded by
`isBalanced`, enforced by a deferred constraint trigger, property-tested
over generated postings) and the availability rule (no two confirmed
reservations of a unit overlap, guarded by `overlaps`, enforced by a range
exclusion constraint, property-tested over generated holds, confirms and
cancels, and raced on two connections).

Each invariant lives in four places, and a change that adds one touches
all four:

1. **The plan.** "How it works" lists every entity's invariants,
   numbered (`I1`, `I2`, …) and cited by the rulings they come from.
   They are what the test-writer transcribes.
2. **The domain layer.** Illegal states are made unrepresentable by
   types where possible (a union of states, not a set of booleans); the
   rest are guarded by named predicates at every transition, so a
   violated invariant is a refused operation, never a corrupt row.
3. **The database.** The critical ones are mirrored as constraints —
   unique, check, foreign key, exclusion — the last safety net, and the
   only one that holds against a bug in every layer above.
4. **The tests.** Each invariant has a property test beside the
   example tests: generate sequences of operations, assert the
   invariant after each ([testing.md §Invariants](testing.md#invariants-and-property-tests)).

## What to deliberately not do

Microservices from the start, event sourcing, command-and-query stores
kept separately, a GraphQL gateway, a container orchestrator, or the
full domain-driven-design ceremony (aggregates and value objects for
everything). Each is a tool for a problem this shape does not have, and
each multiplies what an agent can get wrong. A module leaves the
monolith only when it has a measurably different scaling or deployment
need; the module boundary and the outbox exist so that this remains
possible, which is the only reason to keep the boundary strict now.

## How it meets the pyramid

- The domain is pure, so worked examples become unit tests with no
  setup, and the test-writer can write them from the plan alone.
- Use cases hit a real database, so schema and migration mismatches
  show up at the integration level.
- Transport is tested against the shared types, which double as the
  contract for every client, web and mobile
  ([testing.md §Contract tests](testing.md#contract-tests)).
- Cross-module behavior is tested through events, never through one
  module reading another's tables.
- End-to-end walks stay few: one per critical path.

## Checkpoint checklist

- [ ] The change lives in one module; cross-module access goes through the index or an event, never a table.
- [ ] Transport calls one use case and holds no rule; the domain imports no I/O; the boundary lint is green.
- [ ] Every mutation runs in one use-case transaction and carries an idempotency key.
- [ ] Consequential effects have a durable identity; late duplicates and uncertain provider outcomes cannot repeat an effect merely because a request key expired.
- [ ] Affected money, time and historical-data contracts have approved examples and corresponding tests.
- [ ] Events and jobs implied by the change are written to the outbox in the same transaction; every subscriber is idempotent.
- [ ] Live updates recover from missed notifications and reconnects by reading authorized durable state; duplicate delivery is harmless.
- [ ] Every query is tenant-scoped through the injected context.
- [ ] Each invariant the change touches is listed in the plan, guarded in the domain, mirrored as a constraint where critical, and has a property test.
- [ ] Domain outcomes are typed and mapped to envelope error codes at the edge.
- [ ] Unit tests for the domain from the worked examples; integration tests for the use case against the real database; contract tests for the endpoint and any outside service.
- [ ] A new table or key followed the delete-path rules; the migration is committed.
- [ ] Applicable [operational requirements](operations.md#when-the-requirements-apply), including schema rollout and recovery, are met for the current stage.
- [ ] The applicable critical scenarios below have approved outcomes and
  evidence linked from the increment's verification record.

### Critical scenarios

Use this checklist when a change touches the named behavior. Cite approved
examples and invariants for the expected outcomes; do not infer them from
the implementation. Record justified non-applicability in the
[verification record](task.md#verification-record). This does not waive any
of the test levels, independent authorship, property tests or mutation
checks already required for [consequential changes](task.md#consequential-changes).

| Area | Required scenarios when affected |
|---|---|
| Money | Duplicate requests and provider events; partial failures; rounding boundaries; refund limits; reconciliation with provider state. Preserve the accepted amount, currency and policy; derive exact outcomes from owner-approved examples. |
| Tenant isolation | Another tenant's identifiers on reads, writes, jobs, exports and files; tenant-scoped cache access; changed permissions before replaying stored outcomes; cross-tenant references and connection-context reuse. Verify initial PostgreSQL RLS under the application role alongside application authorization. |
| Inventory | Competing requests for remaining stock or capacity; hold expiry racing confirmation; cancellation racing confirmation or expiry/release, with capacity released once and final invariants preserved; duplicate requests/events; partial failures during allocation or release. Specify the actual backorder, hold and allocation policies first. |
| Recovery | Interrupt and restart a worker around delivery and acknowledgement; retry pending work without repeating effects; expose exhausted or stuck work for controlled investigation and repair. |
| Durable identity | Late request and provider-event duplicates, including after response-cache expiry; a legitimate new operation; an uncertain external outcome. Assert the permitted transitions and final effects under current authorization. |
| Time and historical data | Period and rounding boundaries; missing/ambiguous local times; missing, stale or corrected inputs; explanation of an accepted quote or reproduction of a report under its recorded source and policy versions. |

A concurrency claim requires tests with concurrent transactions against the
real database and migrations, asserting the permitted outcomes and final
invariants. Sequential calls or pure rule tests alone do not prove it.
Retain property tests over operation sequences and mutation checks, including
real database evidence that critical constraints refuse violations. An
inventory policy may permit backorders: the template does not invent a
universal non-negative-stock rule or a universal refund entitlement.
