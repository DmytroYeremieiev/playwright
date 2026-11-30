# Roadmap — Buckets

One bucket at a time. Each bucket gets a plan in `docs/buckets/` before
work starts, and ends with a checkpoint where the owner reviews the
output. A bucket is sized to be a few working sessions, never weeks.
Procedure: [process/buckets.md](process/buckets.md).

The ordering below is a straight line to the success test in the
[charter](00-project-charter.md). <Add a link to the confirmed decision
defining that test, using its actual ID.>
Buckets after it come only once it passes.

| Bucket | Name | Outcome (what exists when it's done) | Checkpoint (what the owner reviews) |
|--------|------|--------------------------------------|--------------------------------------|
| **0** | [Foundation](buckets/bucket-0-foundation.md) | Repository skeleton, stack wired (`<confirmed stack decision link>`), database reachable (`<confirmed data decision link>`), meaningful boundary checks, basic diagnostics and planned recovery. | Repository tour: one command brings up every app with a live health check; meaningful suites green locally and in CI; remaining customer-use evidence identified. |
| **1** | <name> | <what exists> | <what the owner walks through> |
| **2** | <name> | <what exists> | <…> |
| **n** | **Pilot** | A real <customer> runs <the first flow> live after the readiness requirements and release authorization below are satisfied. | Charter success test observed; the required operational evidence was verified before customer use. |

The first affected feature specifies its approved
[data contracts](process/backend.md#data-contracts) and failure scenarios.
Before production customer data or the first customer pilot, whichever comes
first, satisfy the applicable [operational requirements and evidence](process/operations.md#checkpoint-scenarios)
and obtain owner release authorization under the
[existing action rules](process/commits.md#the-authorization-table).
Foundation acceptance, a filled-in plan or a successful rehearsal does not
grant production access or release permission.

## Rules of the road

- **No bucket starts** until the previous bucket's checkpoint is passed.
- **Scope pressure goes to the [backlog](03-backlog.md)**, not into the
  current bucket. If a bucket grows mid-flight, split it (decimal
  numbers: `1.1`, `4.3.2`).
- **Decision drift check**: each bucket plan lists the decision-log
  entries it challenges or changes; the checkpoint restates only those
  for reaffirmation or a superseding decision. Decisions merely relied
  on are cited where they apply, without another confirmation.
- **Keep the active plan's `D#` references current** when the decision
  log changes under it.

## Changes to the ordering

<Dated notes, newest last, each saying what moved and the owner ruling
that moved it. The table above always shows the current order; this
section is why.>
