# Process — the procedures behind AGENTS.md

[AGENTS.md](../../AGENTS.md) states the rules in a form an agent can hold
in mind. The pages here say how each rule is carried out, with the
reasoning, so a rule can be applied to a case the short form did not
foresee. When a page and AGENTS.md disagree, fix the disagreement in the
same change; neither is allowed to drift from the other.

| Page | Covers |
|---|---|
| [repository-context.md](repository-context.md) | identifying template maintenance or product work from origin, record locations, the first product cleanup offer, and the read-only cleanup reference checker |
| [task.md](task.md) | task classes and consequential changes, reuse of approved plans, one verification record, scoped autonomous delivery, when to ask |
| [buckets.md](buckets.md) | one compact plan, optional planning companions, checkpoints and the Built section |
| [traceability.md](traceability.md) | significant decisions, six answers, stable IDs, relationship ownership and gradual enrichment |
| [decisions.md](decisions.md) | one authoritative record per ruling, immediate durable decisions, dated local clarifications and preserved references |
| [writing.md](writing.md) | the shared vocabulary, plain language, phrasing that can be read two ways, how agents present drafts, word budgets for always-loaded pages |
| [code.md](code.md) | annotation, named predicates, no recursion, two-sided contracts, secrets and configuration, schema claims |
| [testing.md](testing.md) | the testing pyramid for agent-written code: the levels per kind of system, independent specification, separation of duties |
| [ui.md](ui.md) | how screens are built: the layer architecture and its dependency rule, the enclosure rule, state and failure rules, the checkpoint checklist |
| [backend.md](backend.md) | how the server is built: the modular monolith, compact or full module layouts with five logical responsibilities, the outbox, tenancy, request and durable operation identity, data contracts, invariants and critical scenarios |
| [configuration.md](configuration.md) | one config file with a section per environment, one package that reads it, validation at boot, the browser's whitelisted subset, the environments |
| [operations.md](operations.md) | staged production readiness: recovery and schema changes, diagnostics and incident response, data lifecycle and operational access, external-work and cost limits |
| [documentation.md](documentation.md) | READMEs, behavior-reference pages, docs moving with code, the human-only Q&A |
| [flows.md](flows.md) | flow docs, approved states and invariants, generated evidence, and exact individual or batch visual-baseline approval and transfer |
| [commits.md](commits.md) | scoped authorization, autonomous delivery, what an increment is, message format |

## The owner and the agent

The **owner** decides what the product is: every decision in the log and
every ruling in a register is theirs. Commit, push and review permissions
follow the [authorization table](commits.md#the-authorization-table).
The **agent** proposes, builds, verifies and records. An agent
never resolves a product question by picking an answer; it presents the
question with a recommendation and waits. An agent never softens a bad
result: failing tests are reported with their output, a skipped step is
reported as skipped, and nothing is called done until it was verified.

## Who is right when sources disagree

There are two questions, and they have two separate ladders. Mixing
them is how a bug becomes a requirement: if the code and its tests
share a wrong assumption and "the code is right" settled every
disagreement, the plan would be rewritten to match the mistake.

**What the product SHOULD do** — intended behavior:

1. **The canonical decision records**, indexed by the decision log, are
   what the owner ruled; the registry is navigation to those records.
2. **The approved bucket plan** is what was agreed to build. Dated
   bucket-only clarifications live in its question section or optional
   register; durable decisions enter the log immediately and are linked
   from the question. A local clarification cannot override the log.
3. **Flow-doc requirements** record the approved states, transitions
   and invariants of each critical journey before tests are written,
   citing the plan and rulings they implement.
4. **The vocabulary** records the words; it never carries a rule.

For UI details, the owner's approved design takes precedence over
conflicting plan text through reconciliation before tests or
implementation: update the affected plan clauses and flow requirements,
and record the design version and approval source. A change to an
existing decision needs a superseding owner ruling; design approval does
not silently override the log. Give the independent tester the reconciled
specification, and pause affected work while conflicts remain
([ui.md](ui.md#appearance-accessibility-language)).

**What the product DOES** — observed behavior:

1. **The code** is what happens.
2. **The proof** — the test, the live walk, the migration that ran — is
   what we can show happens. A flow doc's generated results, screenshots
   and request or event records belong here: evidence for a tested
   build, separate from the requirements they are meant to demonstrate.
3. **The descriptive pages** — behavior-reference pages and READMEs —
   say what happens; when one disagrees with the code or the proof, the
   description is fixed. This rule does not change approved flow-doc
   requirements to match observed behavior.

Not a source at either level: **original ideas** (kept untouched as
history, never read for what to build) and **user-Q&A.md** (for humans).

**Across the two ladders.** When intended and observed behavior
disagree, nobody wins by declaration: it is a defect to investigate.
Either the code is wrong (fix it, with a test that shows the ruling)
or the ruling has been overtaken (raise it with the owner; a new
decision supersedes the old one). A document on the intended ladder is
never edited to match what the code happens to do. When code and proof
disagree, investigate the failure against the approved requirements;
correct the implementation or assertion through the task and
test-writing process. Refresh generated evidence from the passing walk
and update descriptive pages to describe the verified build.
