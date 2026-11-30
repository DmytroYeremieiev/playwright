# Code — rules that hold in every stack

The stack-specific rules (framework, package layout, database access)
are stated in [AGENTS.md §Stack](../../AGENTS.md#stack-and-commands) and
the per-package READMEs. The rules here hold regardless of stack.

<a id="annotate-everything-you-create-or-change"></a>

## Document contracts and non-obvious intent

- Every source file starts with a header comment of one to three lines:
  what the file is for and the decision numbers it implements.
- Public contracts, business predicates, invariants and non-obvious
  behavior get explanatory doc comments. State intent; describe parameters
  and return values when the signature does not make them clear.
- A clearly named private helper may omit a comment that only repeats
  its name. Private visibility does not exempt a business rule, an
  invariant, a subtle side effect or an atomicity requirement.
- Vendored and generated code (a copied design system, generated
  bindings) stays unannotated; the hand-written files around it (theme,
  utilities, scripts, tests) follow the rules above.

A reader — human or agent — should be able to open any file cold and
know in ten seconds why it exists and which ruling it serves.

Keep the explanation where the contract or rule is defined and link to
its approved source. Comments explain facts that names and types cannot;
they do not replace the specification or tests. Hand-written adapters and
helpers still document non-obvious concurrency, authorization and failure
behavior even when their names are clear.

## Named predicates over inline conditions

Business logic expressed as nested or chained ternaries, or as compound
boolean conditions, is extracted into a small named function whose doc
comment states the **intent** — the business rule it implements, such as
"cancel is reachable from anywhere before a terminal state" — not a
restatement of the code.

- **Reuse before writing.** Spell set membership through the predicate
  that already defines the set (`isTerminalStatus`, the `isValid*`
  family) before writing a new one.
- **Never a literal chain.** `x !== 'a' && x !== 'b'` is a copy of the
  set's definition and drifts silently when the set gains a member. A
  query or SQL literal that must inline a set carries a comment naming
  the constant it mirrors, so a search finds every copy.
- **Keep the narrowing.** When a predicate validates a member of a union
  type, write it as a type predicate (`x is T`) so callers keep the
  narrowing; an extraction must never force a cast at the call site.

## Every function answers one question

A function answers exactly one question: a predicate answers one yes/no
("is this bill settleable?"), a calculation produces one value ("what
is this bill's total?"), an action causes one effect ("record this
payment"). Its name is the question; when a doc comment is required, it
explains that contract's intent. If the honest name needs an "and" — `validateAndSave`,
`loadOrCreate`, `formatAndSend` — it is two functions, and the caller
composes them.

- A function that computes AND decides AND writes is three functions:
  the calculation (pure), the predicate (pure), the action (the one
  with a side effect), composed in a use case.
- Reading a value and deciding on it are two questions; so are
  "parse" and "validate"; so are "find" and "create".
- The composition itself is a function, and it answers one question
  too — "what happens when a payment arrives?" — by naming the
  questions it asks, in order, and nothing else.

Why: a function with one question has one worked example to test it
from, one line to read it by, and one place to replace it — the
test-writer can write its test from the signature and the doc comment
alone, which is what the whole testing discipline depends on. A
function answering two questions needs its tests to cover their
product, hides the second question behind the first's name, and cannot
be replaced without touching callers who wanted only one of the two.

### Where the rule needs judgment

The rule is about SCOPE, not length, and not fragment count. Four
cases are easy to get wrong in either direction:

1. **A composition answers a bigger question.** "What happens when a
   payment arrives?" is one question whose answer is five steps. The
   composition is one function; the test that it stays one question is
   that it names its steps in order and holds no logic of its own — no
   condition, no calculation, no formatting inline. Splitting the
   composition further produces fragments nobody can read.
2. **Some find-or-create and read-then-decide pairs are atomic by
   necessity.** An upsert, a compare-and-swap, "claim the next job":
   splitting them introduces the race the combined form existed to
   avoid. Keep the combined form at the adapter or database boundary,
   name it as the one question it answers (`claimNextJob`, never
   `findAndLockAndMark`), and say in its doc comment why it is one.
3. **One question is not ten lines.** A parser that answers "what does
   this string mean?" can be long and still be one question. A function
   is not split because it is long; it is split because its name needs
   an "and". The reverse holds too: a one-line function with two
   effects is two functions.
4. **Framework edges must do two things**, parse and dispatch, and the
   rule holds at one remove: the handler answers "which use case does
   this request mean?", the use case answers the domain question. A
   handler that also decides a domain rule has crossed the layer line
   ([backend.md](backend.md#the-five-layers-inside-a-module)).

## No recursion

Functions never call themselves, directly or through each other.

- Walk trees and nested data with a loop over an explicit work list (an
  array used as a stack or queue).
- Express retries as a loop or a re-armed timer. A timer callback that
  schedules itself again (`setTimeout(() => retry())`) is NOT recursion —
  the call stack unwinds before it runs — and is the one accepted
  self-reference; mark it with a comment saying so.
- A handler that must not fire itself through the event it raises (a
  save that triggers a save, a "changed" handler that changes) stops the
  propagation or guards with a flag, and says so in a comment.

Why: depth is decided by user data (nested menus, layouts, replies), so a
recursive walk overflows the stack on the one tenant that nests deeper
than the tests did; termination and cost are harder to see; and a
recursive handler loops without a stack trace. If a case seems to need
recursion, write the iterative form and record in a comment why the
recursive one was tempting.

## A two-sided contract considers both sides

When a change documents a guarantee that another part of the system is
obliged to honor — a field "always fresh even on unchanged responses",
an event a client must adopt, a header a proxy must forward — the same
increment considers both parties and gives each its own test: one that
the producer honors the guarantee, one that the consumer relies on it.
A producer-side change whose consumer silently drops the value is the
defect this rule exists for: data computed on every request and never
used.

"Considers" rather than "changes", because the two sides are not always
deployed together: a rolling deployment runs old and new servers side
by side, browsers keep cached bundles, and a released mobile app stays
in users' hands for months. So:

- an **additive, compatible** change (a new optional field, a new
  event the old consumer ignores) may need no consumer change; the
  consumer-side test then proves the old consumer still works;
- a **breaking** change follows add → migrate → remove: the producer
  adds the new shape beside the old, consumers move over, and the old
  shape is removed only once every supported deployed version has
  moved — the contract test verifies compatibility against each
  version still supported, not just the one in the tree;
- the increment states the rollout order (which side deploys first and
  why) and when the old field can go.

## Secrets and configuration

- Secret VALUES never appear in the repository, in configuration files,
  in logs, in error messages or in tests. Configuration names secrets;
  one helper resolves a name to a value (environment variable first,
  then a file outside the repository for local development).
- Service addresses and ports live in one configuration file with a
  section per environment, read by ONE package that alone touches the
  process environment; application code never reads `process.env` and
  never hard-codes a host or port. Browsers receive a whitelisted
  subset, never the file. The full design — sections, `APP_ENV`,
  validation at boot, the browser subset — is
  [configuration.md](configuration.md).
- Local development credentials are the defaults of the local stack and
  are documented as such; real environments use their own.

## Schema changes are semantic claims

- Every tenant-owned table carries the tenant key, and every query is
  tenant-scoped; there are no cross-tenant reads.
- A foreign key's delete behavior states something about the business:
  `ON DELETE CASCADE` says "this row cannot outlive that one", which is
  true of a line under an order and false of a financial or audit row
  under an operational one. Choose it per relationship; never accept a
  default. The repository's database package README holds the
  delete-path rules; apply them before adding any table or key.
- Generated migrations are committed; a hand-written migration says in
  its header why it could not be generated.

## Tests

- A behavior has a test at the level where it is decided: a business
  rule in a unit test of its predicate, an endpoint contract in an API
  test, a user journey in a live walk. The levels, per kind of system:
  [testing.md](testing.md).
- A test that proves a documented state derives its assertions from the
  flow doc's approved requirements and cites the clause it proves (see
  [flows.md](flows.md)). Results report what passed or failed;
  screenshots and request or event records demonstrate a required state
  only after its assertions pass. This evidence is never the source of
  the required states or invariants.
- Suites green is a checkpoint criterion; a red suite is reported with
  its output, never summarized as "mostly passing".

## Tests prove the ruling, not the code

The failure this section prevents: an agent writes an implementation on a
wrong assumption, then writes a test by reading that implementation, and
the test passes because it encodes the same wrong assumption. The test
is green and worthless. Every rule below cuts the path from the
implementation to the test's expected values.

- **Expected values come from the ruling.** A test's expected output is
  transcribed from the plan, the decision or an owner-ruled **worked
  example** — concrete inputs and the answer computed by hand, recorded
  in the bucket's documents before the build — and the assertion is
  written in the spec's words. A snapshot file written from the
  program's own output is the failure to avoid: it proves only that the
  code still does what it did. The narrow visual exception is an exact
  image approved by the owner and imported by the independent tester
  through [the baseline handoff](flows.md#baseline-approval-and-transfer);
  it supplies appearance expectations, never behavioral assertions.
- **Red first, for the behavior being changed.** A test for a new rule,
  a changed rule or a fixed bug is shown failing before the change and
  passing after. A first run that passes is not evidence that the
  behavior needed changing; investigate it against the ruling. A
  preservation test (coverage added for behavior that already works, a
  net around a refactoring) may start green and is labelled as such. An
  owner-approved correction to a test may also already pass; classify it
  as a correction and cite the ruling that approved it. Never change a
  correct assertion merely to manufacture a failure.
- **The test author does not read the implementation.** For
  [consequential changes](task.md#consequential-changes), including money,
  tenant isolation, permissions, inventory and protection policy,
  the test is written from the specification alone — by a separate
  session or agent that sees the plan and the function's signature, not
  its body — and reviewed against the specification, not the code.
- **Mutation check before presenting.** Flip the condition or constant
  the rule depends on (change `<` to `<=`, drop one member of the set);
  the test must go red. If it stays green it tests nothing: settle the
  surviving mutation as the third of the four rules in
  [testing.md](testing.md) says, never with a test written from the code.
  For a critical
  rule, record which mutation was tried in the
  [verification record](task.md#verification-record) and link to that
  evidence from the Built section.
- **Every test names the clause it proves** (`D82`,
  `open-questions.md#q4`, `plan.md#6-2a`) in its title or a comment, so
  a reviewer asks "does this assertion match the ruling?" rather than
  "does this pass?". A bucket may keep a traceability table from clause
  to test; a clause with no test is a visible gap, never a silent one.
  The seed lint `seed/tooling/check-test-clauses.mjs` fails a `test` or
  `it` title without a citation, reading the test list from the frozen
  manifest.
- **Review the test diff separately from the code diff.** When
  presenting an increment, link its complete
  [verification record](task.md#verification-record), listing the tests
  added or changed and, for each, the clause and the expected value's
  source. A reviewer who can
  only see "tests pass" cannot catch a test that agrees with a bug.
