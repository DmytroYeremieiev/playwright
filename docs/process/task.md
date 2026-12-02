# Running a task — the eight steps

This is the policy an agent follows from receiving a task to reporting
it done. It is not the agent tool's own loop (read, plan, act, observe,
repeat — every agent tool has that); it is what the owner expects that
loop to do at each turn, written down so the loop does not "finish" with
whatever it was given. Each task follows the steps for its class below;
a task the owner marks **autonomous** changes delivery authorization,
not the required approvals or verification.

## Task classes — scale the steps to the task

Not every task needs a new brief or a long report.
The owner names the class in the task, or the agent proposes one in
step 1 and proceeds on it unless told otherwise:

| Class | Examples | Steps that apply | What the report holds |
|---|---|---|---|
| **read-only** | an audit, a question answered from the code, a review | 0, 1 (restate the question only), 7 | findings with file and line; nothing else |
| **documentation** | a README correction, a glossary entry, a Q&A update | 0, 1, 5 (wording lens), 6, 7 | what changed and why; links checked with the [reference checker](repository-context.md#check-cleanup-references) within its documented scope |
| **ordinary change** | a new endpoint, a screen state, a refactoring without consequential effects | all eight; spec-first where a worked example, contract or ruling exists | outcome, verification record, unresolved items (§7) |
| **consequential rule** | the changes defined below | all eight; spec-first REQUIRED, two readers, mutation check recorded, property tests for touched invariants | the same short report linking complete evidence, including mutations and every repair-loop pass |

### Consequential changes

This is the canonical definition used by AGENTS.md, the testing procedure,
the spec-first skill and both test-writer instructions. A change is
consequential when it affects:

- money, a tenant boundary, a permission or a data migration;
- stock quantities, capacity allocation, reservations, holds, expiry or
  release of inventory;
- test enforcement, approval policy or verification configuration,
  including the instructions that define those protections.

The registry [consequential-paths.md](../consequential-paths.md) lists the
paths where this class is automatic; the CI gate refuses a change under
them that cites no verification record.
Classify by the affected behavior or protection, regardless of file
extension or diff size. Such a policy change in Markdown is not an
ordinary documentation correction. A refactoring of a consequential rule remains
consequential. If the classification is uncertain, resolve it before
implementation. If the consequences grow during work, announce the new
class and reason before continuing under its required steps. File layout,
autonomous mode and a short report never lower the proof obligations.

For protection-policy changes that leave executable behavior unchanged,
use the before-and-after review below instead of product tests. This includes
instruction text in skills or tester definitions and comments in hook or
verification configuration. Eligibility depends on the changed behavior,
not the file type.

Changes to hook matching, commands, executable verification settings or
enforcement logic follow the normal consequential specification-first
workflow, including tests of the changed behavior and relevant integration
checks. For a mixed change, review the policy wording under this procedure
and verify the executable changes under that workflow; text review cannot
replace executable verification.

The standing text-only review procedure:

1. Before editing, list the protection sources that must not change
   (hook scripts, their regression tests, the hook
   registrations) and record their hashes.
2. Write the expected outcomes as numbered scenarios, each stating what
   an agent following the policy must do or must be prevented from doing.
3. A fresh reader who has not seen the edit checks every scenario against
   the old text and then the new text, and reports each as satisfied,
   partial or broken. Repair and re-review until none is broken.
4. Confirm the recorded hashes are unchanged, rerun the hook regression
   suite and the reference checker, and keep the scenarios, the hash list
   and the results in the [verification record](#verification-record).

For a text-only change, record property tests and mutation checks as not
applicable because executable behavior is unchanged. Executable changes
retain mutation checks and property tests for touched invariants under the
normal consequential workflow. Qualifying text-only review needs no
task-specific exception; it does not waive live-guard prerequisites for
executable work.

## 0. Check the guard and repository context

The first reply of a conversation reports the startup banner defined in
[AGENTS.md §At the start of a
conversation](../../AGENTS.md#at-the-start-of-a-conversation), or its absence.
Without the banner there is no phase guard, so no `spec-first` run; say so and
continue with what is safe.

Then identify and announce the
[repository context](repository-context.md) from `origin` before choosing
records for the task. Follow its first product setup cleanup offer when
applicable; this does not change the guard or authorize removal.

## 1. Check the specification

Restate the task in the shared vocabulary in three to six lines: what
changes, for whom, what "done" looks like. Then:

- **List the acceptance criteria** you will be held to. If the task
  gives none, propose them.
- **Check the task against** the decision log, the active bucket plan
  and the vocabulary.
- **Reconcile an approved UI design** with the affected plan clauses and
  flow requirements before tests or implementation, recording its
  approval source. A changed decision needs a superseding owner ruling;
  unresolved conflicts pause the affected work
  ([ui.md](ui.md#appearance-accessibility-language)).
- **Raise now, not at review:** a contradiction with a decision, a
  missing criterion, or two readings that lead to different code. Each
  comes with a recommendation.
- Anything smaller is stated as an assumption, and you proceed.

An approved bucket plan may serve as the task specification, brief and
execution plan. Cite its exact clauses and approval source, then add only
the task's work items and evidence. Do not copy approved requirements into
a second brief or ask for their approval again. A new or changed
requirement is not covered by those references; resolve its approval
before implementing it.

A combined plan is a coordination record, not unrestricted tester input.
For an independent tester, prepare an exact approved-specification extract
that preserves the relevant clause IDs, original anchors and approval
source while excluding execution work items, Built notes, implementation
diagnostics and results. Supply the approved source text rather than an
implementer's summary. The tester reads this extract and does not follow
references back into the mixed plan. Preparation and input isolation follow
[testing.md](testing.md#the-two-details-that-decide-whether-separation-works).

### When there is no specification yet

The specification becomes the task's first deliverable, before any
code. Which form depends on what arrived:

**An idea or a request** ("guests should be able to split a bill"). Write
a **task brief** — normally a section of the active bucket plan. A
separate short repository file is useful only when it improves readability.
The same record can hold the brief and execution plan. Include:

1. the request restated in the shared vocabulary;
2. what "done" looks like, as acceptance criteria;
3. two or three worked examples with concrete values — the ones the
   tests will transcribe;
4. the invariants it touches or adds;
5. what it does not include (the backlog candidates);
6. open questions, each with a recommendation;
7. the decisions it relies on or would change.

Record the brief before code, and commit it first when the
[authorization table](commits.md#the-authorization-table) permits that
action. The owner confirms newly proposed requirements before implementation;
"brief and go" may waive separate brief confirmation only as described
below; steps 2 to 8 then run against it. A requested pull-request
description summarizes and links the file; it never holds the only
copy. Both reviewed and autonomous tasks normally need this
confirmation: an agent that writes the
specification and then tests against its own specification has recreated
the correlated-error problem one level up
([testing.md](testing.md)). The owner's confirmation of the acceptance
criteria and the worked examples is what makes the specification
independent. For a small ordinary task in either mode, the owner may
pre-declare "brief and go"; the agent records the brief's assumptions and proceeds
without separate confirmation of that brief. New consequential business
rules still require owner approval. This waives only brief confirmation.
It does not authorize committing, pushing or any other action whose
permission has not been given.

**A bug report.** The specification is the ruling the bug violates plus
a failing test that reproduces it. Find the decision or plan clause,
write the test from it (red), and that pair is the brief. If no ruling
covers the behavior, it is not a bug yet; it is a question, raised with
a recommendation.

**A big idea** (a new area, a pivot, drafts from elsewhere). It is a
bucket, not a task: the full paper phase applies
([buckets.md](buckets.md#the-paper-phase-of-a-big-bucket)), and this
protocol starts once the plan is confirmed.

The size test: if the brief needs more than one page, or raises a
question that changes a decision, it is a bucket.

## 2. Plan the increment

Work items in order; the files each touches; the tests each needs; which
checklists apply ([ui.md](ui.md), [backend.md](backend.md),
[configuration.md](configuration.md)); and what goes to the backlog
instead. Scope that grows mid-task goes to [the backlog](../03-backlog.md),
never into the task.

The approved plan holds the ordered work items, affected files,
verification and any scoped delivery authorization. Reuse that record for
both the brief and execution plan; link any companion analysis rather
than copying it. Record new plans before code and, in an autonomous task,
commit a new plan first. An already committed approved plan needs no
duplicate planning commit. A requested pull request links this record.

## 3. Build, specification first

- A rule with a worked example, a contract or a ruling goes through the
  `spec-first` skill: signatures, red tests by the test-writer, then the
  implementation. Only ordinary rules may use its one-agent fallback
  when a separate reader is unavailable; consequential rules and visual
  baseline transfers still require a fresh independent tester
  ([testing.md §Strategy 2](testing.md#strategy-2--separation-of-duties)).
- Documents move with the code in the same change: the owning README,
  the flow doc, the behavior page, the vocabulary, the Q&A
  ([documentation.md](documentation.md)).
- Comments and documents pass the plain-language lens before you move
  on ([writing.md](writing.md)); comments follow the applicable intent
  and contract requirements in [code.md](code.md).

## 4. Verify in pyramid order

Static checks → unit → integration and contract → end-to-end and visual,
with the commands AGENTS.md names for this repository. Stop at the first
red level and fix before running the next, so the evidence never shows
an end-to-end run on code whose unit tests were failing. Live suites run
on their isolated stacks, one at a time when they share a resource.

Record each command, its outcome and its duration as you go, not from
memory afterwards. Identify the exact tested content using
[testing.md §Identify the tested content](testing.md#identify-the-tested-content):
before committing, an immutable copy of the proposed working tree is
valid evidence when its base revision and content identity are recorded.
Evidence for HEAD alone does not verify uncommitted changes. CI and merge
verification name the actual commit under test.

A missing or intentionally changed visual baseline follows
[baseline approval and transfer](flows.md#baseline-approval-and-transfer):
capture separate candidates after behavioral assertions pass, obtain
approval of the exact images, transfer through the independent tester,
freeze and rerun the normal comparison. Capture-only runs are pending
visual evidence, not green verification. Image approval is required in
both task modes and does not authorize changing behavioral assertions.

### Verification record

The coordinator assembles the complete evidence once, in the plan or a
linked repository record. Independent testers report only their own
permitted evidence; they do not write this coordination record or read
implementation outcomes, work items, diagnostics or the complete record
to fill its fields. Their input remains the isolated approved specification
and other sources allowed by the spec-first skill. The coordinator adds
their reports without widening those permissions.

Record results as they occur; preserve the output needed to inspect
failures and checkpoint evidence. Other reports link here. Include all
applicable evidence:

- commands, outcomes and durations; links to their retained output;
- exact tested-source identity and frozen test/fixture identity;
- clause → test → expected-value source → genuine red/green
  classification → mutation result;
- specific mutations for consequential rules, every repair-loop pass,
  its ruling and the separate tester's results;
- required independent or fallback verification, with who performed it;
- visual approval source/date, exact image identities and environment,
  import/freeze evidence, comparison and sensitivity-check results;
- checks not run, unmet criteria, and items judged not applicable, each
  with its reason.

Keep verified Built items in the plan and link to them from this record
or other reports. A shorter report never removes a check, a required
approval, source identification or evidence of a failure.

## 5. Self-review the whole diff

Read the full diff as a reviewer, not as its author, against:

- the acceptance criteria from step 1 — each one met, or listed as
  unmet;
- the applicable checklists;
- the test-source rule — for every test, where did the expected value
  come from ([code.md §Tests prove the ruling](code.md#tests-prove-the-ruling-not-the-code));
- the Built-section rule — every departure from the plan has a reasoning
  you re-verified against the code ([buckets.md §The Built section](buckets.md#the-built-section));
- the plain-language lens on every comment and document line.

Stage only the task's files. Anything else you touched is reverted, or
reported with the reason it had to change.

## 6. Commit by mode

The [authorization table](commits.md#the-authorization-table) says what
each mode allows; in short:

**Reviewed increment — the default.** Follow the owner's explicit
permissions for the increment. When a required action is not authorized,
present the verified work and request that permission.

**Autonomous task — explicitly authorized scope.** Record the approved
increment, branch and permitted actions in its plan. Commit and push as
needed within that scope, including necessary repairs, without asking
again. Open a pull request only when requested. A new plan is committed
first; an existing approved plan is reused. New scope, changed rules,
test corrections, exact visual approvals, merging and production
deployment do not inherit the delivery authorization. The
[authorization table](commits.md#the-authorization-table) governs these
separate decisions and actions, including the default-branch and
force-push prohibitions.

## 7. Report

Report in this order, at the scale of the task:

1. what is now true — one to three sentences;
2. the verification summary and a link to the complete
   [verification record](#verification-record), including Built items;
3. unresolved failures, checks not run, unmet criteria and open
   decisions, with reasons and recommendations where a choice is needed.

Read-only and documentation tasks use their class-specific evidence;
no empty evidence file or empty report sections are required. For other
tasks, the linked record retains every required field and the underlying
output; the short report must make unresolved items visible without
requiring the owner to hunt through it.

Nothing is called done that step 4 did not show green. A failing suite
is reported with its output, never as "mostly passing".

## 8. The standing rule: when to ask

This rule is about DECISIONS the agent must not make alone. ACTIONS the
agent must not take unasked — commit, push, open a pull request, merge,
deploy — are governed by the [authorization table](commits.md#the-authorization-table),
whatever this rule says. Within that, ask the owner only for one of
three things:

- **Significant ambiguity** — two readings that produce different code.
- **A destructive or hard-to-reverse action** — deleting data or
  history, dropping a table or column, anything that
  touches another tenant's data, publishing or sending anything outside
  the repository.
- **A blocker after two real fix attempts** — "real" means each attempt
  followed a diagnosis, not a retry of the same thing. The ask carries
  both diagnoses and what was tried.

Everything else: decide, state the assumption in the report, proceed.

## In one screen

| Step | Output |
|---|---|
| 0 guard and context | banner reported; repository context announced; product setup choice offered when applicable |
| 1 specification | cite approved clauses or write missing requirements; consequential rules need owner approval |
| 2 plan | reuse one plan for work items, files, tests, checklists, scope and branch authorization |
| 3 build | red tests first, code, documents in the same change |
| 4 verify | pyramid order, stop at first red, one complete verification record |
| 5 self-review | whole diff against criteria, checklists, test sources, Built reasoning, wording |
| 6 commit | follow scoped authorization; autonomous commits/pushes on the task branch; PR only when requested |
| 7 report | outcome · verification summary and record · unresolved items |
| 8 ask | ambiguity · destructive · blocker after two diagnosed attempts |
