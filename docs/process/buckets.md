# Buckets — how work is cut, planned, built and reviewed

A **bucket** is a unit of work sized to a few working sessions, never
weeks, with one outcome the owner can review. The
[roadmap](../02-roadmap.md) lists them in order; one is active at a time.

The paths below describe product work. For template maintenance, use
the [context-specific records](repository-context.md#where-work-is-recorded)
for plans, rulings, progress and deferred work; keep the product skeletons
free of template repair history. The planning and checkpoint rules still
apply at the task's applicable scale.

## Rules of the road

- **No bucket starts** until the previous bucket's checkpoint is passed.
- **Scope pressure goes to the [backlog](../03-backlog.md)**, not into the
  current bucket. If a bucket grows mid-flight, split it: the new piece
  gets a decimal number (`4.3`, `5.5.1`) and its own plan.
- **Decision drift check**: each plan lists the decision-log entries it
  challenges or changes (a decision the bucket merely relies on is
  cited, not re-confirmed); the checkpoint restates only those entries
  for reaffirmation or a superseding decision.
- **Keep the active plan's decision references current**: when someone
  else changes the decision log, the active plan's `D#` references are
  brought back in line in the same session that notices.
- **Documents first.** An approved plan is written into `docs/buckets/`
  and the roadmap row is updated BEFORE code is written. A plan that
  lives only in chat, or only in a planning pane, was never approved.

### The hotfix route

"One bucket at a time" and "scope pressure goes to the backlog" leave no
normal route for a defect that cannot wait — a production fault, a
security hole, a data error spreading. The route is narrow and
recorded:

1. The owner names it a **hotfix** (the agent may propose; the owner
   decides). The active bucket pauses; its plan gets a dated note.
2. The hotfix has a one-paragraph brief: the ruling it restores, the
   failing test that shows the fault, the smallest change that fixes
   it. No new behavior rides along.
3. It runs the task protocol ([task.md](task.md)) at the consequential
   class, is committed on its own, and is recorded in the decision log
   only if it changed a decision — otherwise in the paused bucket's
   plan under a "Hotfixes during this bucket" list.
4. The active bucket resumes; its plan's note says what changed under
   it.

## The bucket's status

A bucket moves through five states, each recorded in its plan's status
line with the date. "Ready for review" identifies the tested content;
"Accepted" records the actual reviewed commit:

| State | Means | Who sets it |
|---|---|---|
| **Draft** | the plan is being written; only explicitly cited approved rulings are agreed | the agent |
| **Approved** | the owner confirmed the scope and requirements; it cites current durable decisions and dated local rulings | the owner |
| **Active** | work started; the only active bucket | the agent, on the first work item |
| **Ready for review** | all work items done, suites green, Built section re-verified; identify the tested commit or the immutable snapshot's base commit and content identity | the agent |
| **Accepted** | the owner passed the checkpoint at commit `<sha>`; anything sent back became a work item or a backlog entry | the owner |

"Approved" is about the plan; "Accepted" is about the build. Neither
implies delivery permission beyond the owner's explicit authorization.
No bucket becomes Active while another is Active, and none becomes Active
before the previous one is Accepted.

The snapshot option allows precommit review under the
[authorization table](commits.md#the-authorization-table); it does not
authorize a commit. Record its identity and evidence as specified in
[testing.md](testing.md#identify-the-tested-content). Acceptance and CI or
merge verification name the actual commit.

## Shape of a bucket

A small bucket is one file, `docs/buckets/bucket-<n>-<name>.md`. A bucket
whose planning takes more than one document — several rulings, a risk
assessment, drafts from outside — is a folder,
`docs/buckets/bucket-<n>-<name>/`, with `plan.md` as its entry point and
iterations nested inside as `bucket-<n>.<i>-<name>.md`. Skeletons:
[docs/buckets/_template/](../buckets/_template/).

One plan can serve as the task brief, approved specification, execution
plan and verification record. Keep questions, risks, examples and
invariants in it unless a companion file improves readability. Reuse
approved clauses by reference; approval of existing clauses does not
approve new requirements. A compact plan still carries the following
content in this order; companion files hold content once and are linked
from its owning section:

1. **Goal** — what the bucket changes about the product and why now.
   Written so a reader who knows nothing else understands what
   "done" means.
2. **How it works** — approved requirements and their source, the
   entities, states, worked examples and invariants, each citing its
   decision (`D#`) or dated local ruling.
3. **Work items** — the ordered changes, affected files and verification
   for each. Record the task branch, approved scope, permitted delivery
   actions and their approval source here. The checkpoint reviews these.
4. **Decisions touched** — only the decision-log entries this bucket
   challenges or changes. The checkpoint asks the owner to reaffirm or
   supersede each. Decisions merely relied on are cited in the design
   and work items; they do not need another confirmation.
5. **Risks and open questions** — what could go wrong, what is not yet
   ruled, with a recommendation per item.
6. **Checkpoint criteria** — the walks and suites required before the
   build. Keep the complete [verification record](task.md#verification-record)
   here or link it; no required check or approval is removed by combining
   documents.
7. **Built** — added when the work lands; see below.

## The paper phase of a big bucket

A bucket that starts from substantial outside input (drafts from another
discussion, a specification written elsewhere, a pivot) first reconciles
that input with existing decisions. The plan can hold this work. Split
it into the optional companion documents below only when that improves
readability. Preserve original drafts when supplied, and complete the
necessary analysis before the owner confirms the plan. Apply the
[source authority rules](README.md#who-is-right-when-sources-disagree)
when contents disagree.

| Location | Content and when to separate it |
|---|---|
| `original-idea/` | required when outside drafts are supplied: keep them unchanged, with a README recording source and disposition; they are historical input, not requirements |
| `idea-clarified.md` or the plan | reconcile the drafts with shared vocabulary and current decisions; identify disagreements as questions, then link dated rulings rather than copy their substance |
| `open-questions.md` or the plan | each ambiguity, options and recommendation; dated local rulings or links to durable decisions, following [decisions.md](decisions.md#rulings-while-a-bucket-is-being-planned) |
| `risks.md` or the plan | consequences, concrete failure scenarios and the tests or constraints that catch them; retaining the analysis is mandatory when applicable |
| `plan.md` | the approved requirements, work items, checkpoint criteria and links to any separated analysis |

A durable ruling enters the decision log when approved. A bucket-only
clarification remains in its dated question record. Plan confirmation
checks their references; it does not require duplicate records.

## The checkpoint

The owner reviews the bucket's outcome against the checkpoint criteria
written in the plan. The agent prepares:

- the walks (what to open, click, observe) and a link to the complete
  [verification record](task.md#verification-record), including the suites'
  output, approvals and any unresolved items;
- only the decisions the bucket challenges or changes, restated for
  reaffirmation or a superseding decision;
- a link to the Built section, already re-verified (below);
- the glossary entries and Q&A updates the bucket produced.

A checkpoint passes when the owner says so, and the plan's status line
records it: **Accepted** with the date and the reviewed commit. Anything
the owner sends back becomes a work item in the same bucket or a
backlog entry, never a silent fix in the next bucket.

## The Built section

Title it exactly: **Built (`<date>`) — what shipped, and what the build
did that the plan didn't say.** Keep it once in the plan; task reports
link to it. It is a numbered list. Each item:

- names the thing the build did that the plan text did not say (a column
  renamed instead of added, a verb hardened instead of created, a number
  corrected);
- states its **reasoning**: what in the code, the schema, the history or
  the rulings forced or justified it;
- is **re-verified** before the section is presented: the agent opens
  the code, the tests, the migration or the git history the reasoning
  cites and confirms the claim holds and the cited cause exists. "I
  remember doing it for that reason" is not verification.

An item whose reasoning cannot be verified is a finding: fix the code or
the item, do not keep the record. The word "deviated" is not used here;
it is reserved for a design departure that the owner has to rule on,
which is raised as an open question, not recorded as built.

**Why so strict.** The Built section is what a later reader uses to
decide whether the code drifted from the plan. A plausible but false
reason in it is worse than no record: it closes the question with a
wrong answer.
