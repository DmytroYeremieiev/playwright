# Commits — authorization and the message

## The authorization table

This table is the one place that says which actions need the owner's
word, in which mode. Every other page links here instead of restating
it; the "when to ask" rule in [task.md §8](task.md#8-the-standing-rule-when-to-ask)
is about DECISIONS the agent cannot make, while this table is about
ACTIONS the agent may not take unasked.

| Action | Reviewed increment (default) | Autonomous task (owner marked it so) |
|---|---|---|
| confirm new requirements in an agent-written brief | owner confirms before code; "brief and go" may waive separate confirmation only for a small ordinary task | same; consequential business rules still need owner approval |
| approve visual-baseline images | owner approves exact candidates before fixture import ([handoff](flows.md#baseline-approval-and-transfer)) | same; autonomous execution does not approve unseen images |
| commit | owner says "commit" per increment | agent commits on the task branch as the work warrants |
| push | only when explicitly authorized for the increment | agent pushes the named task branch |
| open a pull request | only when asked | only when asked; commit/push authorization alone does not include it |
| merge | owner | owner |
| tag, release, deploy | owner | owner |
| force-push | never | never |
| rebase shared history, delete a branch others have | never unasked, in either mode; a request for one is confirmed as a destructive action | same |
| commit or push directly to the default branch | never | never |

For a small ordinary task in either mode, "brief and go" waives only
separate confirmation of the brief. The agent records its assumptions
and proceeds. It does not approve new consequential business rules or
authorize any delivery action whose permission has not been given.

**How an earlier authorization changes the defaults.** Permission is
scoped to the approved increment and named actions. "Commit" authorizes
a commit; "commit and push" authorizes both. An explicit instruction to
implement, verify, commit and push a named increment authorizes its
completion, including repairs needed to meet the unchanged requirements.
It can span exchanges; it does not expire merely because a verification
check found a defect. New scope or changed requirements need their own
authorization. Record the scope, branch, permitted actions and approval
source in the plan rather than repeatedly asking for the same permission.

A ruling approves the stated requirement, not implementation or release.
A plan approval approves its scope and requirements; delivery actions
remain governed by this table unless explicitly included. Test corrections
follow their separate owner-ruling process. Exact visual approvals,
merging, tagging, release and production deployment never inherit
commit/push permission. Force-push remains prohibited in every mode.

Documentation, closure and glossary commits follow the same table.

Why: the owner reviews increments at the checkpoint, so every commit must
trace back to a permission the owner actually gave. Scoping that
permission to a named increment lets an autonomous task finish, repairs
included, without a question after every defect, while new scope still
comes back for a decision. The default-branch and force-push
prohibitions keep the reviewed history intact: a review point lost once
is lost for every later reader of the history.

## The autonomous task

The existing **autonomous** mode applies when the owner authorizes
implementation and delivery for a named approved increment. The agent
records the scope and task branch, then implements, verifies, commits
and pushes within that authorization, including necessary repairs.
Review remains at the owner checkpoint; a requested pull request is a
review surface, not a required side effect of a push.

Store the approved plan and work items in one repository record before
implementation. Commit a new plan first; reuse an already committed
approved plan without creating a duplicate. A requested pull request
summarizes and links the record; it never holds the only copy. The task
must still satisfy every product approval, test-protection requirement,
verification and checkpoint obligation. Autonomous delivery does not
accept the build on the owner's behalf.

## What an increment is

An increment is one reviewable change: a work item of the active bucket,
a ruling recorded in its authoritative location, a glossary entry with
the exchange that surfaced it, a Built section. Code and the documents it
obliges (README, flow doc, behavior page, vocabulary, Q&A) go in the
same increment, never in a later "docs" commit.

## The message

```
<type>(<scope>): <summary in the shared vocabulary>

<optional body: what and why, in plain language; the decision or ruling
it implements by anchor; what was verified>
```

- `type` is one of `feat`, `fix`, `docs`, `test`, `refactor`, `chore`.
- `scope` is the app, package or bucket (`api`, `storefront`,
  `bucket-6`); omit it for repository-wide changes.
- The summary uses the glossary's words and names the behavior, not the
  files ("record a write-off as its own terminal status", not "update
  orders.ts").
- The body cites decisions and rulings by anchor (`D82`,
  `open-questions.md#q4`).
- Attribution lines the tooling requires go at the end, unchanged.
