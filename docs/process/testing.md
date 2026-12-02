# Testing — the pyramid, applied to code an agent wrote

The traditional testing pyramid still holds for code an agent generates:
many small fast tests at the bottom, fewer slower tests up top. What
changes is the failure to design against. A person who writes a wrong
implementation usually writes the test from a different mental picture
and the two disagree; an agent writes the implementation and the test
from the SAME picture in the same minutes, so a wrong assumption lands
in both and the suite is green. Every rule on this page exists to break
that correlation: the pyramid says at which LEVEL to test, and the two
strategies at the end say against WHAT and by WHOM.

The rules here hold for every kind of system: a web front end, an API or
other back-end service, a set of services talking to each other, a
mobile app. The per-kind table says what each level means in each.

## The levels

### Unit tests — one piece of logic, no I/O

**What they verify:** a function, predicate, calculation, state
transition, validator, view model or UI component, given its inputs,
with nothing outside the process involved: no database, no network, no
clock unless injected.

**What they catch that nothing else does:** the wrong branch, the
off-by-one, the rounding, the missing member of a set; and they catch it
in milliseconds, so they run on every save.

**Where the expected values come from:** the plan's worked examples and
the decision the rule implements, never the implementation. A unit test
of a price calculation asserts the number the owner's example gives, in
the example's words; the test names the clause (`D12`,
`plan.md#pricing`).

**What to keep out:** anything that needs a running service. A "unit"
test that mocks the database is testing the mock's assumptions; move it
up a level.

### Integration tests — two real parts across one boundary

**What they verify:** that two parts the unit tests treated separately
actually fit: a handler and the real database, a client and the real
serializer, a component and the data layer behind it, a message producer
and its consumer's schema.

**What they catch that unit tests miss:** schema mismatches, a column
renamed in a migration but not in a query, a field that serializes as a
string on one side and a number on the other, a time zone applied twice,
a permission check that only ran in the mocked path, a cascade that
deleted an audit row.

**The rule that makes them worth having:** the boundary is REAL. The
database is a real database (a local or containerized instance with the
real migrations applied), not an in-memory stand-in with different
semantics; the HTTP layer is the real router, not a direct function
call; the message schema is the one the other service actually
publishes. A mock is allowed only at the edge the test is not about
(an outside payment provider), and that edge then needs a contract test
(below).

**Where the expected values come from:** the API contract (schema,
OpenAPI or typed shared definitions), the migration, the message schema,
the acceptance criteria — documents that exist independently of the
code under test.

### Contract tests — the boundary between two separately deployed parts

<a id="contract-tests"></a>

A special case of integration that microservices and client apps cannot
do without: when the producer and the consumer are not built or deployed
together, neither side can run the other's code in its tests. A
**contract** is the shared, versioned description of the boundary (an
OpenAPI document, a shared types package, a consumer-written expectation
file), and each side tests against THAT:

- the producer proves it serves what the contract says (every endpoint,
  every status, every field);
- the consumer proves it only relies on what the contract says, by
  running against a stub generated from the contract, never a stub it
  wrote by hand.

A change to the contract is a change both sides see in review. The
contract is the independent specification for the boundary, which is
exactly what an agent-written stub would otherwise lack.

### End-to-end tests — a critical journey through the real stack

**What they verify:** that the system as a whole does the thing a user
came for: scan, order, see it on the kitchen screen; sign up, book,
receive the confirmation. For a service or worker without a screen, the
actor is an API client or event producer: submit a request or event and
observe the required outcome through the public API, emitted event or
delivered result, across the real deployed components.

**What they catch that nothing below does:** the parts fit but the
journey does not — a redirect loop, a token not forwarded between
services, a button the design shows but the page never enables, a push
notification sent to the wrong device.

**How many:** few. Each is a **critical path** with a flow doc
([flows.md](flows.md)); a journey that does not deserve a flow doc does
not deserve an end-to-end test. They run against an isolated stack
(every service, a fresh database with seeded worlds) that is rebuilt from
the same identified source snapshot, so a red run means the code, not
the environment. Before committing, that may be an immutable copy of the
proposed working tree; CI and merge runs use the actual commit under
test ([Identify the tested content](#identify-the-tested-content)).

**Where the expected values come from:** the acceptance criteria and the
flow doc's invariants, written before the walk, in the user's words
("the kitchen screen shows the order within five seconds"); the walk's
assertions transcribe them.

### Two levels the pyramid leaves out

- **Static checks** — the type checker, the linter, schema validation of
  configuration, a dependency audit. The cheapest test there is, and the
  one an agent skips most readily ("it ran"). They gate every commit.
- **The visual drift gate** — for anything with a screen: a screenshot
  comparison at each documented state, with masks over the regions that
  change by nature. It catches what no assertion was written for: a
  layout that collapsed, a theme that stopped applying, a string that
  came back untranslated. The owner approves exact candidate images
  before the independent tester imports them as frozen fixtures; see
  [flows.md](flows.md#baseline-approval-and-transfer).

## What each level means per kind of system

| Level | Web front end | Back-end service | Several services | Mobile app |
|---|---|---|---|---|
| **Static** | type check, lint, bundle size budget | type check, lint, migration lint | per service, plus the contract documents validate | type check, lint, platform API deprecation warnings as errors |
| **Unit** | pure functions, stores and reducers, a component rendered with given props and asserted by what the user sees (text, roles), not by its internals | predicates, calculations, validators, state transitions, the shape builders; time and randomness injected | the same, inside each service | view models, formatters, validation, the offline queue's ordering and retry logic, navigation state |
| **Integration** | a component with its data layer against a request-level stub generated from the contract; routing; form submission end to end inside the app | handler through the real router against the real database with real migrations; auth and tenancy on every route; the write-then-read of a migration | each service against its real database; each boundary covered by a contract test on BOTH sides; message consumers against the published schema | the API client against the contract stub; local persistence (database, keychain) real; platform features (permissions, push, deep links) in an instrumented test on a simulator or emulator |
| **Contract** | the client's expectations of each API, generated from the shared schema | the producer's proof of the schema; a breaking change fails the build | consumer-driven contracts per pair; a registry says which versions are compatible | the app's expectations per API version it still supports in the field |
| **End-to-end** | a browser driver (Playwright or similar) walking the critical paths against the isolated stack; screenshots per state | a critical API or event journey through the isolated service and worker stack, asserting externally visible outcomes; include a front end when it is part of that journey | one journey crossing the services on a composed stack with pinned revisions; the message bus real | a device-automation walk (Maestro, Detox, XCUITest, Espresso) on a simulator or emulator, against the isolated stack, of the two or three journeys the app exists for; a cold start and an offline-then-online walk among them |
| **Visual gate** | per documented state, per viewport that matters | not applicable | not applicable | per documented state, per the smallest and largest supported screen |

Mobile has two extra costs the plan must budget for: device walks are
slow (minutes, not seconds), so the pyramid is steeper there — more
view-model unit tests, fewer device walks; and old app versions stay in
users' hands, so the contract tests cover every API version the app
still supports, not only the current one.

## Strategy 1 — independent specification

Never let the implementation be the source of what "correct" means. A
test's expected values come from an approved independent source. For
behavior, that source exists before the code and the code cannot change
it. Visual pixels have one explicit exception: the owner's approval of
the exact captured images through the
[baseline handoff](flows.md#baseline-approval-and-transfer).

| Level | The independent source |
|---|---|
| Unit | the owner-ruled **worked example** in the plan: concrete inputs, the answer computed by hand; the decision the rule implements |
| Integration | the **migration**, the **shared type definitions**, the **acceptance criteria** |
| Contract | the **contract document** itself, versioned and reviewed |
| End-to-end | the **flow doc's invariants**, written in the user's words before the walk |
| Visual | the **approved design**, previous accepted baseline when present, and the owner's approval of exact candidate images before fixture import |

### Invariants and property tests

An invariant (a statement true in every reachable state — see
[backend.md §Invariants](backend.md#invariants)) is the strongest
independent source of all, because it says nothing about how the code
gets from one state to another. It is tested as a **property test**: a
generator produces inputs and sequences of operations, the test runs
them and asserts the invariant after each step, and the library shrinks
a failing sequence to the smallest one that still fails. One property
test often replaces a dozen example tests and finds the sequence nobody
wrote down.

- Every invariant listed in the plan gets a property test at the unit
  level (the domain is pure, so no setup is needed) and, for those
  mirrored as database constraints, an integration test that the
  constraint refuses the violation.
- The generator is written from the types, not from the
  implementation. A property test asserts the invariant, or compares
  the code against an **independent reference model** (a simpler,
  obviously-correct version written from the spec — model-based
  testing); it never asserts a value that was read off the
  implementation.
- A property test that never fails under mutation of the rule it
  guards (flip a guard, drop a constraint) is testing nothing; apply
  the mutation check.

Four rules follow, and they are not optional
([code.md §Tests prove the ruling](code.md#tests-prove-the-ruling-not-the-code)):

1. **Red first, for the behavior being changed.** A test for a new rule,
   a changed rule or a fixed bug is shown failing before the change and
   passing after; one that passes on its first run proved nothing about
   that change. A **preservation test** — added coverage for behavior
   that already works, or a net around a refactoring — may start green,
   and says so in its title or a comment, so nobody reads it as proof
   of a change. An owner-approved correction to a test may also already
   pass; classify it as a correction and cite the ruling that approved
   it. Never change a correct assertion merely to manufacture a failure.
   An unrelated compile or setup error is not a failing assertion for
   the rule.
2. **No expected values from output.** A snapshot written from what the
   program printed proves the program still prints it. Output snapshots
   used as expected values are allowed only for the visual gate, where a
   person approved the exact images and the independent tester imported
   them through [the handoff](flows.md#baseline-approval-and-transfer).
   This does not restrict immutable source copies that identify the
   tested build.
3. **Mutation check before presenting.** For each changed rule, flip the
   condition or constant it depends on; the test must go red. Restore
   the implementation and confirm a passing rerun. Record the mutation
   tried when the rule is critical.

   A surviving mutation, one that passes every test, is a question.
   Settle it before presenting, and never with a test written from the
   code:

   - A clause of the approved specification states the case, so a test is
     missing or asserts too little. Report the clause and the mutation to
     the owner. Frozen tests change only on the owner's ruling: a test
     writer then adds or corrects the test as a ruled repair under
     `tests`.
   - No clause requires the mutated code. Remove what the mutation showed
     to be unneeded (the condition, the branch or the value) and rerun
     the tests.
   - The code is needed and no clause says why, or you cannot tell which
     of these three cases it is. A rule is missing: stop and take it to
     the owner. Do not fill the gap with an expected value taken from the
     code or from your own reading of what it should do. The owner's
     answer becomes a clause, and its test is added as in the first case.

   Then repeat the mutation check for that rule. Record each surviving
   mutation and how it was settled in the
   [verification record](task.md#verification-record).
4. **Every test names its clause.** `D12`, `open-questions.md#q4`,
   `plan.md#6-2a` — in the test title or a comment, so review asks
   "does this match the ruling?" and a clause with no test is a visible
   gap.

## Strategy 2 — separation of duties

The agent that wrote the implementation has the wrong assumption in
mind; asked to write the test, it writes the assumption down again.
The workflow is tests first, with a separate reader by default:

**Tests from the specification by a separate reader, before the
implementation exists; then the implementation.** The `spec-first`
skill is this workflow made mechanical: signatures only, the
test-writer in a fresh context writes red tests from the plan and the
signatures, the implementer makes them pass under the phase guard. It
applies to every rule that has a worked example, a contract or a
ruling. A fresh independent reader is REQUIRED — no exception by
judgment — for [consequential changes](task.md#consequential-changes),
including money, tenant isolation, permissions, inventory and protection
policy. The task procedure owns that definition regardless of file type or
change size. For those rules,
if no fresh reader is available, ask the owner for a separate tester
session.

For visual comparisons, the tester still writes the assertions and
capture/comparison definitions first. Only the approved image fixtures
may arrive after implementation, through the
[baseline handoff](flows.md#baseline-approval-and-transfer). Missing
initial images mean a pending visual gate, not behavioral red-first
evidence. A baseline import may already pass; report it as establishment
or an approved update, separately from the behavioral tests.

Two situations change the mechanics, not the order:

- **The implementation already exists** (legacy code gaining tests, a
  rule found untested). In the separate-reader path, the tester never
  reads it: it gets a verified checkout at a revision before the implementation, or a
  disposable Git checkout with the rule's bodies removed. Copy in the
  current approved specification, signatures and test configuration. Worktree
  isolation alone does not select that revision or copy these files.
  Initialize and probe the phase in that actual tester checkout. The
  tester writes from the spec; the reviewed tests are transferred and
  then run against the real code and every failure is investigated as a
  disagreement between the spec and the code — see the two ladders in
  [README.md](README.md#who-is-right-when-sources-disagree).
- **A separate reader is unavailable.** Only ordinary rules may use the
  one-agent fallback in `spec-first`. Record why a separate reader is
  unavailable and any prior exposure to the implementation; do not
  claim independent authorship. The same agent verifies the startup
  banner and live probe, writes tests from approved clauses under
  `tests`, records red evidence before changing behavior, freezes tests
  and fixtures, then implements under `implement`. Disagreements and
  owner-ruled test corrections follow the same repair discipline. A
  separate verification pass by a review agent or the owner checks each
  test's expected values against its clause before the checkpoint is
  accepted. Report that verification or leave it pending. This branch
  requires no extra commit or approval beyond existing authorization.
  Visual-baseline transfers always require a fresh independent tester;
  this fallback never imports approved images itself.

In every form, the review question for a test is never "does it pass?"
but "where did its expected value come from, and does that source say
so?". Keep the tests added or changed and, for each, the clause and source
of the expected value in the increment's complete
[verification record](task.md#verification-record). Reports and checkpoints
link to that record instead of copying it. All red/green, mutation, repair,
test-freeze and visual-approval evidence remains required.
The coordinator assembles this complete record. Independent testers report
only their own isolated evidence; they neither read implementation results
nor write a non-test evidence document through the test-only phase.

### The two details that decide whether separation works

**Order.** In the separate-reader path, the tester is spawned BEFORE
the implementation exists. An instruction not to read the implementation
holds until the first confusing case; an implementation that is not in the tree cannot be
read. So: signatures first (types, stubs that throw, the schema), tests
from the spec and the signatures, then bodies. If the implementation
already exists, the tester gets a tree without it (a worktree at the
earlier commit or a disposable Git checkout with the bodies removed),
including on every repair iteration. The owner's working files are never stashed or
reset to create that tree. The tester's context must separately be fresh;
a worktree does not erase inherited conversation history. In the
ordinary-only fallback, tests still precede the behavior change, but
the same agent's prior code exposure remains a stated limitation.

An approved plan may also contain work items, Built notes and verification
results. Before supplying it to an independent tester, the coordinator
prepares an approved-specification-only extract in the tester tree. Retain
the requirements, worked examples, invariants, signatures, approval evidence
and original clause/anchor mapping; exclude execution plans, implementation
notes, Built sections and observed implementation results. Do not copy the
mixed original into that tree or let the tester follow references back to
it. Provide any referenced approved requirements as equally clean extracts.
Apply the same filtering to repairs and visual-baseline transfers. Combining
the owner's records never combines the tester's and implementer's inputs.

**What happens when a test fails.** The implementer's reflex is to edit
the test. A failing test is a disagreement between two readings of the
specification; the implementer reports it — the test, the observed
behavior, the clause — and the specification (or the owner) decides.
The moment the implementer may "fix" a test, the separation is gone.

### How it is enforced here

The template ships the mechanism as configuration for Claude Code and
Codex, sharing one guard script and one phase file so an implementer in
one tool and a tester in the other see the same rules. A derived
repository keeps it and extends the test-file patterns for its stack.
The pieces, their registration in both tools, what the guard does and
what it cannot enforce are described in the hooks'
[README](../../scripts/agent-hooks/README.md); this page keeps the rules.

- **The phase guard** (`scripts/agent-hooks/phase-guard.py`) is a
  PreToolUse hook on the editing tools of both tools. The phase lives in
  `.agents/phase` of the checkout holding the edited file, git-ignored:
  `tests` allows only test files and fixtures, `implement` refuses them,
  absent means no restriction. It sees the editing tools only; a Bash
  event exits 0 uninspected.
- **The startup banner** (`session-start.py`) places a line starting
  `phase-guard: startup hook ran for <tool> …` in the agent's context,
  with the phase state, then a `repository-context:` JSON line. When the
  line is absent the hooks did not load: Claude Code reads
  `.claude/settings.json` from the folder it was opened in, so open the
  repository root; Codex loads `.codex/` only for a trusted project
  (`projects."<path>".trust_level = "trusted"` in `~/.codex/config.toml`)
  and runs a hook only after `/hooks` reviewed and trusted it. Startup
  delivery alone does not prove edit-guard enforcement; `spec-first`
  probes that separately.
- **The tester tree command** (`tester_tree.py`) prepares the tester's
  worktree, phase and probe directory and prints the probe record. The
  command prepares; only the tester's refused write of `probe_file`
  proves the guard is live.
- **The test-writer** has the same instructions in both tools
  (`.claude/agents/test-writer.md`, `.codex/agents/test_writer.toml`) and
  starts with a fresh context; **spec-first** (`.agents/skills/spec-first`)
  orders the run: prepare the tester tree and probe `tests` →
  specification-derived tests → review and freeze → `implement` →
  disagreements go to the owner → ruled repairs under `tests` → mutation
  check, every surviving mutation settled → present.

Two checks run at the merge gate and see what the hook cannot. The
**frozen-test manifest** `.agents/frozen-tests.json`, written by
`scripts/agent-hooks/frozen_tests.py freeze` while the phase reads `tests`,
lists every test and fixture file with its hash; `check` fails a tree where
a listed file changed or disappeared or an unlisted test or fixture appeared,
and fails a commit range that changed the manifest without a commit carrying
a `Ruling:` trailer (a first freeze excepted). It covers every write path
the hook never sees: shell commands, scripts, variable expansion, other
programs. The **consequential-path gate**
`scripts/agent-hooks/consequential_paths.py` fails a range that changes a
path listed in [docs/consequential-paths.md](../consequential-paths.md)
unless a commit carries a `Consequential-evidence:` trailer naming the
verification record. The merge gate `.github/workflows/ci.yml` runs
the hook suite on macOS and Linux, the reference checker, the frozen-test
check and the consequential gate on every pull request and on every push
to `main`; the two checks' contract and worked examples are in the
[enforcement-seed record](../../template_maintenance/bucket-template-enforcement-seed.md).

What no mechanism enforces, the review still checks: that the prompt to
the tester did not describe the intended implementation; that the worked
example was ruled by the owner rather than written by the same agent in
the same session; that the tester's context was fresh; and that a manifest
change carries its ruling. Both tools call their hooks a guardrail, not a
security boundary.

## Running them

Run this template's hook regressions and the merge-gate checks from the
repository root with Python 3 and Git, using the commands in
[AGENTS.md §Template tooling](../../AGENTS.md#template-tooling). The hook
suite creates disposable Git fixtures and checks the guard's decisions
and the checkers' output against their contracts; an empty test
discovery run is not successful verification. The seed packages' tests
need Node 24 and a reachable PostgreSQL and fail, not skip, without it;
a product runs the seed lints themselves (`seed/tooling/README.md`).

Order the suites by cost so a cheap failure stops an expensive run:
static → unit → integration and contract → end-to-end and visual. All
of them gate a merge to the default branch; the first three gate every
commit locally. End-to-end suites run against an isolated stack built
from the identified content described below, never against a shared
long-lived environment. Allocate distinct resources per run and worker
and validate ownership before migrating, resetting or seeding, as
specified in
[configuration.md](configuration.md#2-one-file-one-section-per-environment).
Report infrastructure failures separately from behavior assertion
failures. A red suite is reported with its output, never summarized as
"mostly passing".

### Identify the tested content

For precommit end-to-end verification, an immutable copy of the proposed
working-tree content is a valid alternative to committed content. Record
its base commit and a content identity, such as a SHA-256 digest of the
source archive or a manifest of file paths and hashes. The copy includes
the task's changed and new files and preserves deletions; its identity
covers the source, tests, configuration and lockfiles used
for the build. Exclude secrets and unrelated work, and record any
excluded working-tree changes so the scope of the evidence is clear.
Build every component from that same copy; keep generated results
separate from the identified input. This needs no temporary commit or
additional commit permission.

Record the snapshot's identity with the commands, outcomes and durations.
A run against HEAD alone does not verify an uncommitted change. If the
proposed build inputs change, the old result remains evidence only for
the old snapshot; rerun the affected checks on a newly identified copy.
CI and merge verification instead name the actual commit under test and
build from that commit. In either case, record any separately versioned
components or dependencies by their pinned revisions or versions.
