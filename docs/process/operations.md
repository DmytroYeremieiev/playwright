# Operations — prepare, prove and recover

This procedure defines what a product must establish as it takes on data,
dependencies and customers. Writing instructions or enabling a provider's
backup option is not evidence that the product can recover or is ready for
customer use. Apply the requirements to the actual product; do not add
unused infrastructure or invent service targets, providers or business rules.

Keep approved requirements in the active plan and decisions in their
[authoritative record](decisions.md). The owning app or deployment README
holds actual commands, configured values, operational owners and response
instructions. Keep verification once in the existing
[task record](task.md#verification-record), with the tested build, environment,
results and unresolved items. Other documents link to that evidence.

The [authorization table](commits.md#the-authorization-table) and
[standing rule](task.md#8-the-standing-rule-when-to-ask) still govern actions.
An approved recovery plan or passing rehearsal does not authorize production
access, destructive changes, deployment or release. Existing secret rules,
tenant checks, RLS and consequential-change verification remain in force.

## When the requirements apply

| Stage | Required work |
|---|---|
| Foundation | Establish the local and CI execution path, meaningful import-boundary checks, basic diagnostics and the planned recovery approach. Identify who will choose recovery objectives and which evidence must exist before customer use. |
| First affected feature | Specify its approved data contracts and failure outcomes before implementation. Add the applicable recovery, migration, monitoring, retention, access and work-limit requirements with the feature. Use the [backend scenarios](backend.md#critical-scenarios) and the scenarios below. |
| Before production customer data or the first customer pilot, whichever comes first | Demonstrate applicable recovery, failure response, access, data lifecycle and resource limits on an isolated stack. Resolve missing evidence and obtain the owner's release authorization under the existing action rules. |

Record a reason for each requirement judged inapplicable. A missing value,
untested instruction or placeholder is an unresolved requirement, not evidence
of readiness. Revisit applicability when a feature changes the data held,
external effects, operating cost or recovery procedure.

## Recovery

The owner chooses the maximum acceptable data loss and recovery time for the
product. Define what those objectives measure: how far recovered data may
trail the failure, when recovery timing starts and when service is considered
usable. Do not substitute a provider's advertised capability for a measured
product result.

Document the backup scope, frequency, retention, access and restore commands
in the owning README. Include database state, owned files and the application
version, schema and configuration needed to interpret and serve that state.
Explain how required secrets are retrieved by name through the approved
secret mechanism; never put their values in instructions or evidence.

Rehearse restoration before the customer-use stage above, and when a change
invalidates the previous evidence:

1. Confirm an authorized, isolated restore target and its access controls.
   Prevent it from sending live messages, charging customers or executing
   other external effects. Use only data authorized for this purpose; an
   isolated copy still follows the data-access and deletion rules below.
2. Identify the backup, its recovery point, the tested build and configuration.
   Restore every required store and file set using the documented commands.
3. Check data integrity, critical domain invariants and authorized/refused
   access, including tenant isolation under the actual application role.
   Establish what data was recovered and what was lost.
4. Reconcile external effects completed after the recovered point with the
   provider or other authoritative record. A restored pending job may already
   have charged, sent or allocated something. Keep uncertain work stopped
   until its outcome is resolved; restoring a database does not undo an
   outside effect or permit its repetition.
5. Account for deletions and access changes made after the backup. Apply the
   approved deletion and retention policy before restored data is served or
   pending work is released. An old backup must not silently restore access
   to deleted data. Keep the evidence needed for this reconciliation under
   its approved retention and access policy.
6. Measure recovery time and data loss against the owner's objectives. Record
   checks, gaps and the conditions for resuming service. Actual reopening of
   access or work follows the existing action permissions.

## Schema changes

Each schema change states the rollout order and the versions of applications,
workers and clients that must work together. Prefer adding compatible fields
or structures, migrating users and data, then removing the old form only when
supported consumers no longer require it. Verify both sides of a changed
contract across every still-supported deployed version.

Define bounded backfill batches, time and concurrency limits, resumable
progress, stopping conditions and checks for completeness and invariants.
Rehearse the migration and interruption/restart against a real isolated
database using the real migrations and representative authorized data.

State what recovery does if migration or deployment stops halfway. Distinguish
rolling back application code from restoring or repairing data: application
rollback does not imply schema rollback, and destructive transformations may
not be reversible. Verify that the proposed recovery works with the remaining
schema and reconciles external effects. Shared-environment migrations and
destructive actions retain their existing approvals; a successful rehearsal
does not grant them.

## Diagnostics and incident response

Use structured, redacted logs with request/job correlation and the identity of
the tested build. Follow the [secret rules](configuration.md); avoid logging
request bodies or personal data merely because they help debugging. Retain
diagnostic data only for its approved purpose and period.

Choose service signals and actionable limits for the critical paths actually
present. Consider failures, latency, capacity pressure, dependency failures,
stuck or exhausted work and stale data. Define how each signal is measured,
what crosses its limit, who receives the notification and what they should do.
An unused dashboard or an alert with no responder is not an operating plan.

The owning README gives commands and responsibility for identifying affected
operations or tenants, containing the failure, diagnosing it, recovering and
checking that service is usable. Include escalation when the first responder
cannot recover it, and how required customer communication is authorized.
Record incident evidence without exposing secrets or customer data; track
needed repairs through the normal plan/backlog process.

Before customer use, exercise an applicable failure on an isolated stack.
Show that the intended notification path reaches its responder and that the
response instructions support diagnosis and recovery. Record the observed
signal, notification, actions and outcome once in the task record. Testing an
alert expression alone does not prove the notification or response procedure.
External notifications and other effects follow existing action permissions.

## Data lifecycle and operational access

When affected data first appears, specify its collection purpose, sensitive
locations, permitted readers, retention and deletion behavior. Cover database
rows, files, generated exports, diagnostic records and the backup lifecycle.
State when backups expire and how later deletions are honored after restore.
Define how accepted inputs and policy identities needed to explain historical
quotes or reproduce reports are retained under the approved access policy.
This does not authorize rewriting immutable historical ruling evidence.

Exports obey tenant scope and current permissions at creation and access.
Specify their delivery, expiry and deletion, including copies stored outside
the database. Test refused access as well as allowed access; database RLS alone
does not protect a file, generated export or administrative interface.

Production data is excluded from agent prompts and test fixtures by default.
An exception needs an explicit purpose and scope under existing action
permissions. Repository access or a recovery task does not imply unrestricted
production-data access. Protect and dispose of authorized copies according to
the same approved lifecycle.

Separate routine runtime, migration and deployment access. Administrative
repairs use authorized, scoped operations and leave an audit record of who
acted, why, the affected records and the outcome without copying sensitive
values into that record. Preserve domain invariants and tenant checks; an
administrative role is not permission to bypass the approved business rules.

## Limits on external work and cost

When introducing a paid dependency or expensive operation, define explicit
budgets and work limits at the applicable operation, tenant and service scopes.
Set finite timeouts, retry counts, concurrency and behavior when a limit is
reached or a budget is exhausted. State how limits are measured, reserved or
counted so concurrent requests and retries cannot each admit work against the
same remaining allowance.

Validate limits through the existing [configuration boundary](configuration.md).
Keep actual values and provider choices in the owning README and product
configuration; do not add another environment reader or production defaults.
Credentials remain private and test targets isolated.

Test concurrent admission, repeated failures and retries at the limits,
including the final refused or stopped outcome. A timeout may leave a provider
outcome uncertain: reconcile it using the durable business identity before
repeating an effect, as required by the [backend contracts](backend.md).
Finite retries do not make blind payment or allocation retries safe.

Provider billing alerts can arrive after spending occurs. They are useful
notifications, not a hard application spending cap; enforce the product's
approved limits where work is admitted and executed.

## Checkpoint scenarios

Derive expected outcomes from approved clauses and examples. Existing test
levels, independent authorship, property tests and mutation checks still apply
to consequential executable rules. Link evidence once in the task record.

| When affected | Show this outcome |
|---|---|
| Restore | The authorized isolated restore meets chosen objectives; integrity and access hold; completed external effects and later deletions are reconciled before serving data or releasing work. |
| Schema change | Supported versions coexist; bounded backfill stops and resumes safely; recovery after interruption preserves approved data meaning and invariants. |
| Operational failure | A meaningful failure reaches the intended responder, who can diagnose and recover it using the documented instructions. |
| Data lifecycle/access | Retention and deletion cover each location and backup recovery; exports and repairs refuse unauthorized access and leave suitable audit evidence. |
| Paid or expensive work | Concurrent requests and retries respect applicable limits; exhaustion has a defined outcome and uncertain effects are reconciled before repetition. |
